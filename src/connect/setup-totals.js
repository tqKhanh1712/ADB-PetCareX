// data.sql stores TongTien = 0 and is loaded before the triggers exist,
// so invoice totals are computed once here. Same rule as sp_TinhLaiTongTien.
const { createConnection } = require('./lib/db');

const sql = `
    UPDATE HoaDon HD
    JOIN (
        SELECT ID_HoaDon, SUM(ThanhTien) AS TongTien
        FROM (
            SELECT PK.ID_HoaDon, CD.Gia_DichVu AS ThanhTien
            FROM PhieuKham PK JOIN ChiNhanh_DichVu CD ON PK.ID_DichVu = CD.ID_DichVuDuocDung
            UNION ALL
            SELECT TP.ID_HoaDon, CD.Gia_DichVu
            FROM DichVu_TiemPhong TP JOIN ChiNhanh_DichVu CD ON TP.ID_DichVu = CD.ID_DichVuDuocDung
            UNION ALL
            SELECT MH.ID_HoaDon, SP.GiaBan * MH.SoLuong
            FROM DichVu_MuaHang MH JOIN SanPham SP ON MH.ID_SanPham = SP.ID_SanPham
        ) ChiPhi
        GROUP BY ID_HoaDon
    ) T ON T.ID_HoaDon = HD.ID_HoaDon
    SET HD.TongTien = T.TongTien`;

// Yearly spending decides who keeps a membership tier, so it needs the imported invoices too.
const spendingSql = `
    INSERT INTO TongChiTieuNam (ID_TaiKhoan, Nam, TongTienNamNay)
    SELECT ID_TaiKhoan, YEAR(NgayLap), SUM(TongTien) FROM HoaDon
    WHERE ID_TaiKhoan IS NOT NULL
    GROUP BY ID_TaiKhoan, YEAR(NgayLap)
    ON DUPLICATE KEY UPDATE TongTienNamNay = VALUES(TongTienNamNay)`;

const db = createConnection();
db.query(`${sql}; ${spendingSql}`, (error, results) => {
    if (error) {
        console.error(error.message);
        process.exitCode = 1;
    } else {
        console.log(`Updated totals of ${results[0].affectedRows} invoices`);
    }
    db.end();
});
