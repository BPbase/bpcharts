// Capture chart layers at their measured positions, including Canvas foreignObjects.
export async function downloadChart(container: HTMLElement, name: string) {
  const box = container.getBoundingClientRect()
  const ns = 'http://www.w3.org/2000/svg'
  const root = document.createElementNS(ns, 'svg')
  root.setAttribute('width', String(box.width))
  root.setAttribute('height', String(box.height))
  for (const source of container.querySelectorAll<SVGSVGElement>(
    '[data-part] > svg, [data-part] svg:not(svg svg), [data-legend] svg:not(svg svg)'
  )) {
    const rect = source.getBoundingClientRect()
    const copy = source.cloneNode(true) as SVGSVGElement
    copy.setAttribute('x', String(rect.left - box.left))
    copy.setAttribute('y', String(rect.top - box.top))
    copy.setAttribute('width', String(rect.width))
    copy.setAttribute('height', String(rect.height))
    copy.style.cssText = ''
    const canvases = source.querySelectorAll('canvas')
    copy.querySelectorAll('foreignObject').forEach((node, i) => {
      const image = document.createElementNS(ns, 'image')
      image.setAttribute('href', canvases[i].toDataURL())
      image.setAttribute('width', String(rect.width))
      image.setAttribute('height', String(rect.height))
      node.replaceWith(image)
    })
    root.append(copy)
  }
  // Use the rendered card geometry so that reordered panels retain their titles in a combined PNG.
  const tables = container.querySelectorAll<HTMLTableElement>('.bp-tabular table')
  if (!root.childElementCount && !tables.length) throw new Error('No chart layers')
  function label(content: string, x: number, y: number, fill: string, bold: boolean, size = 14) {
    const node = document.createElementNS(ns, 'text')
    node.setAttribute('x', String(x))
    node.setAttribute('y', String(y))
    node.setAttribute('fill', fill)
    node.setAttribute('font-family', 'sans-serif')
    node.setAttribute('font-weight', bold ? '600' : '400')
    node.setAttribute('font-size', String(size))
    node.setAttribute('dominant-baseline', 'central')
    node.textContent = content
    root.append(node)
  }
  for (const title of container.querySelectorAll<HTMLElement>('.bp-card-head strong, .bp-status')) {
    const rect = title.getBoundingClientRect()
    const color = getComputedStyle(title).getPropertyValue('--bp-accent').trim() || '#374151'
    const y = rect.top - box.top + rect.height / 2
    if (title.tagName === 'STRONG') label('●', rect.left - box.left - 24, y, color, true, 18)
    label(title.textContent ?? '', rect.left - box.left, y, '#374151', true)
  }
  for (const table of tables) {
    const panel = table.parentElement!.getBoundingClientRect()
    const rowHeight = Math.min(28, (panel.height - 8) / table.rows.length)
    const columnWidth = (panel.width - 24) / table.rows[0].cells.length
    for (const row of table.rows) {
      for (const cell of row.cells) {
        label(
          cell.textContent ?? '',
          panel.left - box.left + 12 + cell.cellIndex * columnWidth,
          panel.top - box.top + 4 + (row.rowIndex + 0.5) * rowHeight,
          '#374151',
          row.rowIndex === 0,
          Math.min(13, rowHeight * 0.78, columnWidth / 7)
        )
      }
    }
  }
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' })
  )
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(box.width * 2)
    canvas.height = Math.ceil(box.height * 2)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const a = document.createElement('a')
    a.href = canvas.toDataURL()
    a.download = name + '.png'
    a.click()
  } finally {
    URL.revokeObjectURL(url)
  }
}
