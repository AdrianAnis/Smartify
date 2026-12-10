import { buildKisiTable, type KisiFormat, type KisiIsi } from "@/lib/kisi-kisi/table";

export function KisiTablePreview({ isi, format }: { isi: KisiIsi; format: KisiFormat }) {
  const table = buildKisiTable(isi, format);
  return (
    <div
      role="region"
      aria-label="Tabel kisi-kisi, bisa digeser ke samping"
      tabIndex={0}
      className="focus-ring overflow-x-auto rounded-md border border-border bg-card"
    >
      <table className="w-full min-w-[720px] border-collapse text-left text-base">
        <thead className="bg-soft">
          <tr>
            {table.headers.map((header) => (
              <th key={header} scope="col" className="border-b border-border px-4 py-3 font-semibold text-foreground">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-border last:border-b-0 align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-4 py-3 leading-6 text-foreground">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
