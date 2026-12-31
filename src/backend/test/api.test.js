// Runs the real server against the local index database.
// Start MySQL and run the setup first (see README). Reads and one rolled-back write only.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = 5055;
let server;
let db;

const get = async (url) => {
    const response = await fetch(`http://127.0.0.1:${PORT}${url}`);
    return { status: response.status, body: await response.json() };
};

before(async () => {
    process.env.ENV_PROFILE = 'index';
    db = require('../config/database');
    server = spawn(process.execPath, ['server.js'], {
        cwd: path.join(__dirname, '..'),
        env: { ...process.env, PORT, TZ: 'Asia/Ho_Chi_Minh' },
        stdio: 'ignore'
    });
    for (let i = 0; i < 50; i++) {
        try { await get('/'); return; } catch { await new Promise((r) => setTimeout(r, 100)); }
    }
    throw new Error('Server did not start');
});

after(async () => {
    server?.kill();
    await db?.pool.end();
});

const endpoints = [
    '/api/chinhanh', '/api/thucung', '/api/khachhang', '/api/hoadon', '/api/dichvu',
    '/api/khachhang/KH00000001', '/api/hoadon/HD00000001',
    '/api/customer/list', '/api/customer/products', '/api/customer/categories', '/api/customer/services',
    '/api/customer/doctor-schedules', '/api/customer/membership/KH00000001', '/api/customer/pets/KH00000001', '/api/customer/exam-history/TC00039124',
    '/api/doctor/list', '/api/doctor/pending-exams', '/api/doctor/medicine?query=a', '/api/doctor/medical-records/TC00039124',
    '/api/doctor/schedule?doctorId=NV00000123&date=2025-01-01',
    '/api/staff/lookup?query=0995478832', '/api/staff/by-branch/CN001',
    '/api/manager/thongke-tonghop?startDate=2025-06-01&endDate=2025-06-30',
    '/api/manager/doanhthu-chinhanh?reportType=THANG&month=6&year=2025',
    '/api/manager/doanhthu-sanpham?startDate=2025-06-01&endDate=2025-06-30',
    '/api/manager/hieusuatbacsi?month=6&year=2025', '/api/manager/top-dichvu', '/api/manager/thongke-hoivien'
];

for (const url of endpoints) {
    test(`GET ${url}`, async () => {
        const { status, body } = await get(url);
        assert.equal(status, 200, JSON.stringify(body));
        assert.equal(body.success, true);
    });
}

test('an unknown customer returns 404', async () => {
    assert.equal((await get('/api/khachhang/KH99999999')).status, 404);
});

const revenueIn = async (from, to) => {
    const [[row]] = await db.pool.query(
        'SELECT COUNT(*) AS n, SUM(TongTien) AS total FROM HoaDon WHERE NgayLap >= ? AND NgayLap < ?', [from, to]);
    return row;
};

for (const [name, query, from, to] of [
    ['day', 'reportType=NGAY&date=2025-06-10', '2025-06-10', '2025-06-11'],
    ['month', 'reportType=THANG&month=12&year=2024', '2024-12-01', '2025-01-01'],
    ['quarter', 'reportType=QUY&quarter=4&year=2024', '2024-10-01', '2025-01-01'],
    ['year', 'reportType=NAM&year=2024', '2024-01-01', '2025-01-01']
]) {
    test(`branch revenue by ${name} covers exactly that period`, async () => {
        const { body } = await get(`/api/manager/doanhthu-chinhanh?${query}`);
        const expected = await revenueIn(from, to);
        assert.ok(expected.n > 0);
        assert.equal(body.data.reduce((sum, row) => sum + row.SoLuongDonHang, 0), expected.n);
        const total = body.data.reduce((sum, row) => sum + row.TongDoanhThu, 0);
        assert.ok(Math.abs(total - expected.total) <= expected.total * 1e-6);
    });
}

test('the default summary starts on the first day of this month', async () => {
    const { body } = await get('/api/manager/thongke-tonghop');
    assert.match(body.period.startDate, /-01$/);
});

test('summary includes the last day and counts an invoice with two exams once', async () => {
    const connection = await db.getConnection();
    const summary = async () => {
        const [[rows]] = await connection.query("CALL sp_QuanLy_ThongKeTongHop('2030-01-01', '2030-01-31', NULL)");
        return rows;
    };
    try {
        await connection.beginTransaction();
        await connection.query(`INSERT INTO HoaDon (ID_HoaDon, NgayLap, ID_NhanVien, ID_TaiKhoan)
            VALUES ('TEST000001', '2030-01-31 15:00:00', 'NV00000155', 'KH00000001')`);
        await connection.query(`INSERT INTO PhieuKham (ID_PhieuKham, ID_HoaDon, ID_DichVu, ID_ThuCung) VALUES
            ('TEST000001', 'TEST000001', 'CNDV001', 'TC00000001'), ('TEST000002', 'TEST000001', 'CNDV002', 'TC00000001')`);
        const [[invoice]] = await connection.query("SELECT TongTien FROM HoaDon WHERE ID_HoaDon = 'TEST000001'");
        const rows = await summary();
        assert.ok(invoice.TongTien > 0, 'the trigger should compute the total');
        assert.equal(rows.length, 1);
        assert.equal(rows[0].SoLuotKham, 2);
        assert.equal(rows[0].TongDoanhThu, invoice.TongTien);
    } finally {
        await connection.rollback();
        connection.release();
    }
});

// Business rules in docs/ba/02-yeu-cau.md. Every case is rolled back.
const rule = (name, run) => test(`rule ${name}`, async () => {
    const connection = await db.getConnection();
    const query = async (sql, params) => (await connection.query(sql, params))[0];
    try {
        await connection.beginTransaction();
        await run(query);
    } finally {
        await connection.rollback();
        connection.release();
    }
});
// Gives the tier to a member without spending this year, so the test does not depend on the sample data.
const memberOfTier = async (query, tier) => {
    const [member] = await query(
        `SELECT TK.ID_TaiKhoan AS id, TC.ID_ThuCung AS pet FROM TaiKhoanThanhVien TK JOIN ThuCung TC USING (ID_TaiKhoan)
         WHERE TK.SoDiem = 0 AND TK.ID_TaiKhoan ${tier === 'CD001' ? '<' : '>='} 'KH00010000'
           AND NOT EXISTS (SELECT 1 FROM TongChiTieuNam N WHERE N.ID_TaiKhoan = TK.ID_TaiKhoan AND N.Nam = YEAR(CURDATE()))
         LIMIT 1`);
    await query('UPDATE TaiKhoanThanhVien SET ID_CapDo = ? WHERE ID_TaiKhoan = ?', [tier, member.id]);
    return member;
};
const loyalty = async (query, id) => (await query(
    'SELECT ID_CapDo AS tier, SoDiem AS points FROM TaiKhoanThanhVien WHERE ID_TaiKhoan = ?', [id]))[0];
const employee = async (query, role) => (await query(
    "SELECT ID_NhanVien AS id FROM NhanVien WHERE ID_ChiNhanh = 'CN001' AND ID_ChucVu = ? LIMIT 1", [role]))[0].id;
const book = "CALL sp_KhachHang_DatLichOnline(?, ?, 'CN001', 'DV001', '2035-01-10 09:00')";

rule('BR-06: a walk-in exam earns the same points as an online booking', async (query) => {
    const member = await memberOfTier(query, 'CD001');
    await query("CALL sp_NhanVien_TaoPhieuKhamTrucTiep(?, ?, 'DV001')", [await employee(query, 'CV003'), member.pet]);
    assert.equal((await loyalty(query, member.id)).points, 3); // 150,000 / 50,000
});

rule('BR-08: a small purchase does not lower the tier', async (query) => {
    const member = await memberOfTier(query, 'CD003');
    await query(book, [member.id, member.pet]);
    assert.deepEqual({ ...await loyalty(query, member.id) }, { tier: 'CD003', points: 3 });
});

rule('BR-07: spending 12 million in a year raises the tier to VIP', async (query) => {
    const member = await memberOfTier(query, 'CD001');
    for (const [spending, tier] of [[4999999, 'CD001'], [5000000, 'CD002'], [12000000, 'CD003']]) {
        await query("DELETE FROM TongChiTieuNam WHERE ID_TaiKhoan = ?", [member.id]);
        await query(`INSERT INTO HoaDon (ID_HoaDon, ID_NhanVien, ID_TaiKhoan) VALUES (?, 'NV00000155', ?)`, [`TEST${tier}`, member.id]);
        await query('UPDATE HoaDon SET TongTien = ? WHERE ID_HoaDon = ?', [spending, `TEST${tier}`]);
        assert.equal((await loyalty(query, member.id)).tier, tier);
    }
});

rule('BR-02: a pet can only be booked by its owner', async (query) => {
    const [owner, other] = [await memberOfTier(query, 'CD001'), await memberOfTier(query, 'CD003')];
    await assert.rejects(query(book, [owner.id, other.pet]), /không thuộc tài khoản/);
});

rule('BR-04: only a veterinarian can record a result, once', async (query) => {
    const member = await memberOfTier(query, 'CD001');
    await query(book, [member.id, member.pet]);
    const [{ id }] = await query('SELECT ID_PhieuKham AS id FROM PhieuKham WHERE ID_ThuCung = ? ORDER BY ID_PhieuKham DESC LIMIT 1', [member.pet]);
    const save = async (role) => query("CALL sp_BacSiGhiKetQua(?, ?, 'ho', 'cảm', '', NULL)", [id, await employee(query, role)]);
    await assert.rejects(save('CV003'), /bác sĩ/);
    await save('CV001');
    const [{ TrangThai }] = await query('SELECT TrangThai FROM PhieuKham WHERE ID_PhieuKham = ?', [id]);
    assert.equal(TrangThai, 'Đã khám');
    await assert.rejects(save('CV001'), /đã được khám/);
});

rule('BR-09 and BR-11: vaccination is accepted by service type, and quantities must be positive and in stock', async (query) => {
    const member = await memberOfTier(query, 'CD001');
    const staff = await employee(query, 'CV002');
    await query("INSERT INTO HoaDon (ID_HoaDon, ID_NhanVien, ID_TaiKhoan) VALUES ('TEST000001', ?, ?)", [staff, member.id]);
    const vaccinate = (service) => query(
        "CALL sp_ThemPhieuTiemPhong('TEST000001', ?, ?, ?, 'VX001', CURDATE(), 1, NULL, 0)", [service, staff, member.pet]);
    await vaccinate('CNDV002');
    await assert.rejects(vaccinate('CNDV001'), /không phải loại Tiêm Phòng/);

    const [product] = await query('SELECT ID_SanPham AS id, SoLuongTonKho AS stock FROM SanPham WHERE SoLuongTonKho > 1 LIMIT 1');
    const buy = (quantity) => query("CALL sp_ThemDonMuaHang('TEST000001', 'CNDV009', ?, ?)", [product.id, quantity]);
    await assert.rejects(buy(-5), /lớn hơn 0/);
    await assert.rejects(buy(product.stock + 1), /không đủ/);
    await buy(2);
    const [{ stock }] = await query('SELECT SoLuongTonKho AS stock FROM SanPham WHERE ID_SanPham = ?', [product.id]);
    assert.equal(stock, product.stock - 2);
});

rule('BR-15: a tier is kept only with enough spending in the finished year', async (query) => {
    const [{ year }] = await query('SELECT YEAR(CURDATE()) AS year');
    const members = await query("SELECT ID_TaiKhoan AS id FROM TaiKhoanThanhVien LIMIT 8");
    // [tier before, spending last year, spending this year, tier after]
    const cases = [
        ['CD003', 8000000, 0, 'CD003'], ['CD003', 7999999, 0, 'CD002'], ['CD003', 2999999, 0, 'CD001'],
        ['CD002', 3000000, 0, 'CD002'], ['CD002', 2999999, 0, 'CD001'], ['CD003', null, 0, 'CD001'],
        ['CD003', 0, 12000000, 'CD003'], ['CD001', 0, 0, 'CD001']
    ];
    for (const [i, [tier, last, current]] of cases.entries()) {
        const { id } = members[i];
        await query('DELETE FROM TongChiTieuNam WHERE ID_TaiKhoan = ?', [id]);
        await query('UPDATE TaiKhoanThanhVien SET ID_CapDo = ? WHERE ID_TaiKhoan = ?', [tier, id]);
        for (const [y, spent] of [[year - 1, last], [year, current]]) {
            if (spent !== null) await query('INSERT INTO TongChiTieuNam (ID_TaiKhoan, Nam, TongTienNamNay) VALUES (?, ?, ?)', [id, y, spent]);
        }
    }
    await assert.rejects(query('CALL sp_XetGiuHang(?)', [year]), /năm đã kết thúc/);
    for (let run = 1; run <= 2; run++) {
        await query('CALL sp_XetGiuHang(?)', [year - 1]);
        for (const [i, expected] of cases.entries()) {
            assert.equal((await loyalty(query, members[i].id)).tier, expected[3], `run ${run}, case ${i}`);
        }
    }
});

rule('BR-16: members short of the threshold are reminded once per period', async (query) => {
    const members = await query('SELECT ID_TaiKhoan AS id FROM TaiKhoanThanhVien LIMIT 3');
    const [short, safe, basic] = members.map((m) => m.id);
    for (const [id, tier, spent] of [[short, 'CD003', 6000000], [safe, 'CD003', 8000000], [basic, 'CD001', 0]]) {
        await query('DELETE FROM ThongBao WHERE ID_TaiKhoan = ?', [id]);
        await query('DELETE FROM TongChiTieuNam WHERE ID_TaiKhoan = ?', [id]);
        await query('UPDATE TaiKhoanThanhVien SET ID_CapDo = ? WHERE ID_TaiKhoan = ?', [tier, id]);
        await query('INSERT INTO TongChiTieuNam (ID_TaiKhoan, Nam, TongTienNamNay) VALUES (?, YEAR(CURDATE()), ?)', [id, spent]);
    }
    for (const period of ['GIUA_NAM', 'GIUA_NAM', 'CUOI_NAM', 'CUOI_NAM']) await query('CALL sp_NhacGiuHang(?)', [period]);
    const rows = await query('SELECT ID_TaiKhoan AS id, Dot AS period, SoTienConThieu AS missing FROM ThongBao WHERE ID_TaiKhoan IN (?) ORDER BY ID_ThongBao', [[short, safe, basic]]);
    assert.deepEqual(rows.map((r) => ({ ...r })), [
        { id: short, period: 'GIUA_NAM', missing: 2000000 }, { id: short, period: 'CUOI_NAM', missing: 2000000 }
    ]);
});

test('membership progress, and a reminder that disappears once read', async () => {
    const [[row]] = await db.pool.query(`SELECT TK.ID_TaiKhoan AS id FROM TaiKhoanThanhVien TK
        WHERE TK.ID_CapDo = 'CD001' AND NOT EXISTS (SELECT 1 FROM TongChiTieuNam N WHERE N.ID_TaiKhoan = TK.ID_TaiKhoan AND N.Nam = YEAR(CURDATE())) LIMIT 1`);
    const url = `/api/customer/membership/${row.id}`;
    try {
        await db.pool.query("UPDATE TaiKhoanThanhVien SET ID_CapDo = 'CD002' WHERE ID_TaiKhoan = ?", [row.id]);
        const [{ insertId }] = await db.pool.query(
            "INSERT INTO ThongBao (ID_TaiKhoan, Nam, Dot, SoTienConThieu) VALUES (?, YEAR(CURDATE()), 'GIUA_NAM', 3000000)", [row.id]);
        const { data } = (await get(url)).body;
        assert.deepEqual([data.Hang, data.ConThieuGiuHang, data.HangNamSau], ['Thân thiết', 3000000, 'Cơ bản']);
        assert.deepEqual(data.HangTiepTheo, { Hang: 'VIP', Moc: 12000000, ConThieu: 12000000 });
        assert.equal(data.LoiNhac.ID_ThongBao, insertId);

        const read = await fetch(`http://127.0.0.1:${PORT}${url}/reminders/${insertId}/read`, { method: 'POST' });
        assert.equal(read.status, 200);
        assert.equal((await get(url)).body.data.LoiNhac, null);
    } finally {
        await db.pool.query('DELETE FROM ThongBao WHERE ID_TaiKhoan = ?', [row.id]);
        await db.pool.query("UPDATE TaiKhoanThanhVien SET ID_CapDo = 'CD001' WHERE ID_TaiKhoan = ?", [row.id]);
    }
});

test('yearly jobs: reminders in July and December, review on 1 January', async () => {
    const [events] = await db.pool.query(`SELECT EVENT_NAME AS name, CONCAT(INTERVAL_VALUE, ' ', INTERVAL_FIELD) AS every,
        STATUS AS status, DATE_FORMAT(STARTS, '%m-%d %H:%i') AS at
        FROM information_schema.EVENTS WHERE EVENT_SCHEMA = DATABASE() ORDER BY at`);
    const job = (name, at) => ({ name, every: '1 YEAR', status: 'ENABLED', at });
    assert.deepEqual(events.map((e) => ({ ...e })), [
        job('ev_XetGiuHang', '01-01 00:05'), job('ev_NhacGiuHang_GiuaNam', '07-01 08:00'), job('ev_NhacGiuHang_CuoiNam', '12-01 08:00')
    ]);
});
