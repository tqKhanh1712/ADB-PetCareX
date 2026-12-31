// Sample data for membership tiers. Imported tiers are random and do not match any spending,
// so they are replaced: 300 members get a tier with purchases that explain it, everyone else is "Cơ bản".
//   purchases  before setup-totals.js: tiers and two purchases (last year, this year) per member
//   reminders  after setup-triggers.js: the reminders of the current period
// 10 of the 300 have not spent enough this year and lose their tier at the next review.
const { createConnection } = require('./lib/db');

const purchases = `
    UPDATE TaiKhoanThanhVien SET ID_CapDo = 'CD001', SoDiem = 0;

    -- The first names of the alphabet, because the customer portal lists those.
    CREATE TEMPORARY TABLE tmp_Mau AS
    SELECT ID_TaiKhoan, n, IF(n % 5 = 0, 'CD003', 'CD002') AS ID_CapDo,
           n IN (2, 4, 5, 7, 9, 10, 12, 14, 15, 20) AS SapTut
    FROM (SELECT ID_TaiKhoan, ROW_NUMBER() OVER (ORDER BY HoTen, ID_TaiKhoan) AS n
          FROM TaiKhoanThanhVien TK
          WHERE EXISTS (SELECT 1 FROM ThuCung TC WHERE TC.ID_TaiKhoan = TK.ID_TaiKhoan)) X
    WHERE n <= 375 AND n % 5 <> 3;

    SELECT MAX(CAST(SUBSTRING(ID_HoaDon, 3) AS UNSIGNED)) INTO @maHD FROM HoaDon;
    SELECT ID_SanPham, GiaBan INTO @sp, @gia FROM SanPham ORDER BY ID_SanPham LIMIT 1;
    SET @dauNam = MAKEDATE(YEAR(CURDATE()), 1);

    CREATE TEMPORARY TABLE tmp_MuaHang AS
    SELECT ID_TaiKhoan, n, MAKEDATE(YEAR(CURDATE()) - 1, 30 + n % 300) AS NgayLap,
           CEIL(IF(ID_CapDo = 'CD003', 12500000, 5200000) / @gia) AS SoLuong,
           ROW_NUMBER() OVER (ORDER BY n) AS stt
    FROM tmp_Mau;
    INSERT INTO tmp_MuaHang
    SELECT ID_TaiKhoan, n, @dauNam + INTERVAL FLOOR(n / 375 * TIMESTAMPDIFF(MINUTE, @dauNam, NOW())) MINUTE,
           CASE WHEN SapTut AND n = 20 THEN FLOOR(1500000 / @gia)
                WHEN SapTut AND ID_CapDo = 'CD003' THEN FLOOR(5000000 / @gia)
                WHEN SapTut THEN FLOOR(2000000 / @gia)
                ELSE CEIL((IF(ID_CapDo = 'CD003', 8500000, 3300000) + n % 4 * 700000) / @gia) END,
           300 + ROW_NUMBER() OVER (ORDER BY n)
    FROM tmp_Mau;

    INSERT INTO HoaDon (ID_HoaDon, NgayLap, ID_NhanVien, ID_TaiKhoan, ID_HinhThucTT)
    SELECT CONCAT('HD', LPAD(@maHD + M.stt, 8, '0')), M.NgayLap, NV.ID, M.ID_TaiKhoan, 'TT001'
    FROM tmp_MuaHang M
    JOIN (SELECT MIN(ID_NhanVien) AS ID, ID_ChiNhanh, ROW_NUMBER() OVER (ORDER BY ID_ChiNhanh) - 1 AS cn
          FROM NhanVien GROUP BY ID_ChiNhanh) NV ON NV.cn = M.n % (SELECT COUNT(DISTINCT ID_ChiNhanh) FROM NhanVien);
    INSERT INTO DichVu_MuaHang (ID_HoaDon, ID_DichVu, ID_SanPham, SoLuong)
    SELECT HD.ID_HoaDon, CD.ID_DichVuDuocDung, @sp, M.SoLuong
    FROM tmp_MuaHang M
    JOIN HoaDon HD ON HD.ID_HoaDon = CONCAT('HD', LPAD(@maHD + M.stt, 8, '0'))
    JOIN NhanVien NV ON NV.ID_NhanVien = HD.ID_NhanVien
    JOIN ChiNhanh_DichVu CD ON CD.ID_ChiNhanh = NV.ID_ChiNhanh
    JOIN DichVu DV ON DV.ID_DichVu = CD.ID_DichVu AND DV.Loai_DichVu = 'BAN';

    UPDATE TaiKhoanThanhVien TK
    JOIN tmp_Mau M ON M.ID_TaiKhoan = TK.ID_TaiKhoan
    JOIN (SELECT ID_TaiKhoan, SUM(SoLuong) * @gia AS Tien FROM tmp_MuaHang GROUP BY ID_TaiKhoan) T ON T.ID_TaiKhoan = TK.ID_TaiKhoan
    SET TK.ID_CapDo = M.ID_CapDo, TK.SoDiem = ROUND(T.Tien / 50000)`;

const reminders = "CALL sp_NhacGiuHang(IF(MONTH(CURDATE()) = 12, 'CUOI_NAM', 'GIUA_NAM'))";

const step = { purchases, reminders }[process.argv[2]];
if (!step) throw new Error('Usage: node setup-loyalty-sample.js purchases|reminders');

const db = createConnection();
db.query(step, (error) => {
    if (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
    db.end();
});
