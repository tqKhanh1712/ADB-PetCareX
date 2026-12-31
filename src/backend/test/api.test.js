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
        env: { ...process.env, PORT },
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
    '/api/customer/doctor-schedules', '/api/customer/pets/KH00000001', '/api/customer/exam-history/TC00039124',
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
