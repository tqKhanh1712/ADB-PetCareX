const { createConnection } = require('./lib/db');

const db = createConnection();

console.log('🔍 Đang kiểm tra dữ liệu trên Aiven...');

// Kiểm tra thử bảng ChucVu (Dữ liệu mồi)
db.query('SELECT count(*) FROM ChiNhanh_DichVu', (err, results) => {
    if (err) {
        process.exitCode = 1;
        console.error('❌ Lỗi:', err.message);
    } else {
        console.log('\n✅ Bảng chi nhánh dich vu (Dữ liệu mồi):');
        console.table(results); // In ra dạng bảng đẹp mắt
    }
});

// Kiểm tra thử bảng Giong (Xem có bao nhiêu dòng rồi)
db.query('SELECT COUNT(*) AS TongSoDong FROM Giong', (err, results) => {
    if (!err) {
        console.log('\n✅ Tổng số dòng trong bảng Giong:');
        console.log(`👉 ${results[0].TongSoDong} dòng`);
    }
    db.end();
});