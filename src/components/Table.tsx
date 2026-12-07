export function Table({
  value,
}: {
  value: { caption?: string; hasHeaderRow?: boolean; rows?: { _key: string; cells?: string[] }[] }
}) {
  const rows = value.rows ?? []
  if (!rows.length) return null
  const [head, ...rest] = value.hasHeaderRow ? rows : [null, ...rows]
  return (
    <div className="my-8 overflow-x-auto">
      <table>
        {value.caption && <caption className="text-left text-sm text-stone-500">{value.caption}</caption>}
        {head && (
          <thead>
            <tr>
              {head.cells?.map((c, i) => (
                <th key={i} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rest.map((r) =>
            r ? (
              <tr key={r._key}>
                {r.cells?.map((c, i) => (
                  <td key={i}>{c}</td>
                ))}
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </div>
  )
}
