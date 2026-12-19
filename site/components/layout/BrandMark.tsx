import { useId } from 'react'

/**
 * BPCharts 標誌「軌道星球」的特寫：星球佔滿整個圓，斜切的軌道從表面劃過，圓以外的部分裁掉。
 * 軌道兩側以遮罩在星球上切出間隙，縮到 16px 仍可辨識。
 * 星球與軌道使用 --brand，深色模式自動換成較淺的主色。favicon 版本見 app/icon.svg。
 */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  // useId 可能含冒號等字元，url(#…) 參照前先轉成安全字元
  const id = 'bp-mark-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <defs>
        <clipPath id={id + '-clip'}>
          <circle cx="16" cy="16" r="16" />
        </clipPath>
        <mask id={id + '-gap'} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
          <rect width="32" height="32" fill="#fff" />
          <path d={ORBIT} transform={RING} fill="none" stroke="#000" strokeWidth="8" />
        </mask>
      </defs>
      <g clipPath={`url(#${id}-clip)`} style={{ fill: 'var(--brand, #587791)', stroke: 'var(--brand, #587791)' }}>
        <circle cx="16" cy="16" r="16" stroke="none" mask={`url(#${id}-gap)`} />
        <path d={ORBIT} transform={RING} fill="none" strokeWidth="3.6" strokeLinecap="round" />
      </g>
    </svg>
  )
}

// 原設計（星球半徑 9）放大 16/9 倍：軌道以星球中心為原點，逆時針傾斜 25°，只畫在星球前方的下半弧。
const RING = 'translate(16 16) rotate(-25)'
const ORBIT = 'M -25.8 0 A 25.8 8.9 0 0 0 25.8 0'
