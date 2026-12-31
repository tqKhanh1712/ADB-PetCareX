import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { API_URL } from '../config.js'

const money = (amount) => Math.round(amount).toLocaleString('vi-VN') + ' đ'

function Progress({ label, note, value, target, done }) {
    const percent = Math.min(100, Math.floor((value / target) * 100))
    return (
        <div style={{ marginTop: 'var(--spacing-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-xs)' }}>
                <strong>{label}</strong>
                <span>{money(value)} / {money(target)}</span>
            </div>
            <div
                role="progressbar"
                aria-label={label}
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                style={{ height: 10, borderRadius: 5, background: 'var(--border-color)', overflow: 'hidden' }}
            >
                <div style={{ width: `${percent}%`, height: '100%', background: done ? 'var(--success)' : 'var(--accent-primary)' }} />
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 'var(--spacing-xs)' }}>{note}</p>
        </div>
    )
}

function MembershipCard({ customerId }) {
    const [membership, setMembership] = useState(null)

    useEffect(() => {
        let active = true
        fetch(`${API_URL}/customer/membership/${customerId}`)
            .then(res => res.json())
            .then(body => { if (active && body.success) setMembership(body.data) })
            .catch(err => console.error('Load membership error:', err))
        return () => { active = false }
    }, [customerId])

    if (!membership) return null

    const { Hang, SoDiem, Nam, ChiTieu, MocGiuHang, ConThieuGiuHang, HangNamSau, HangTiepTheo, LoiNhac } = membership
    const kept = ConThieuGiuHang === 0

    const dismiss = async () => {
        setMembership({ ...membership, LoiNhac: null })
        try {
            await fetch(`${API_URL}/customer/membership/${customerId}/reminders/${LoiNhac.ID_ThongBao}/read`, { method: 'POST' })
        } catch (err) {
            console.error('Read reminder error:', err)
        }
    }

    return (
        <div className="card" style={{ marginBottom: 'var(--spacing-xl)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>🏅 Hạng {Hang}</h3>
                <span style={{ color: 'var(--text-muted)' }}>{SoDiem} điểm</span>
            </div>

            {LoiNhac && (
                <div role="status" style={{
                    marginTop: 'var(--spacing-md)',
                    padding: 'var(--spacing-md)',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    borderLeft: '4px solid var(--warning)'
                }}>
                    <strong>Còn {money(ConThieuGiuHang)} để giữ hạng {Hang}</strong>
                    <p style={{ margin: 'var(--spacing-xs) 0 var(--spacing-md)' }}>
                        Hạn đến hết ngày 31/12/{Nam}. Nếu chưa đủ, hạng của bạn sẽ chuyển thành {HangNamSau}.
                    </p>
                    <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
                        <Link to="/customer/products" className="btn btn-primary">Xem sản phẩm</Link>
                        <Link to="/customer/booking" className="btn btn-secondary">Đặt lịch khám</Link>
                        <button className="btn btn-ghost" onClick={dismiss}>Đã hiểu</button>
                    </div>
                </div>
            )}

            {MocGiuHang > 0 && (
                <Progress
                    label={`Giữ hạng ${Hang}`}
                    value={ChiTieu}
                    target={MocGiuHang}
                    done={kept}
                    note={kept ? `Bạn đã đủ mốc giữ hạng cho năm ${Nam + 1}.` : `Cần thêm ${money(ConThieuGiuHang)} trước hết ngày 31/12/${Nam}.`}
                />
            )}
            {HangTiepTheo && (
                <Progress
                    label={`Lên hạng ${HangTiepTheo.Hang}`}
                    value={ChiTieu}
                    target={HangTiepTheo.Moc}
                    note={`Cần thêm ${money(HangTiepTheo.ConThieu)} trong năm ${Nam}. Đủ mốc là lên hạng ngay.`}
                />
            )}
        </div>
    )
}

export default MembershipCard
