import { buildKisiTable, type KisiIsi } from "@/lib/kisi-kisi/table";

export function KisiTablePreview({ isi }: { isi: KisiIsi }) {
  const table = buildKisiTable(isi);
  return (
    <div
      role="region"
      aria-label="Tabel kisi-kisi, bisa digeser ke samping"
      tabIndex={0}
      className="focus-ring overflow-x-auto rounded-md border border-border bg-card"
    >
      <table className="w-full min-w-[720px] border-collapse text-left text-base">
        <thead>
          <tr>
            {table.headers.map((header) => (
              <th key={header} scope="col" className="border border-border px-4 py-3 font-semibold text-foreground">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border border-border px-4 py-3 leading-6 text-foreground">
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
