import { NextRequest, NextResponse } from "next/server";
import * as xlsx from "xlsx";
import {
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { supabaseServer } from "@/lib/supabase/server";
import { requireQuizOwner } from "@/lib/quiz/quiz-owner";
import { DIFFICULTY_LABELS } from "@/lib/quiz/labels";
import { safeCell } from "@/lib/export/safe-cell";
import { KISI_FORMAT_LABELS, buildKisiTable, isKisiFormat, parseKisiIsi, type KisiTable } from "@/lib/kisi-kisi/table";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function tableCell(text: string, bold = false) {
  return new TableCell({ children: [new Paragraph({ children: [new TextRun({ text, bold })] })] });
}

async function buildDocx(title: string, info: string[], table: KisiTable) {
  const doc = new Document({
    sections: [
      {
        properties: { page: { size: { orientation: PageOrientation.LANDSCAPE } } },
        children: [
          new Paragraph({ text: title, heading: HeadingLevel.HEADING_1 }),
          ...info.map((line) => new Paragraph({ text: line })),
          new Paragraph({ text: "" }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ tableHeader: true, children: table.headers.map((header) => tableCell(header, true)) }),
              ...table.rows.map((row) => new TableRow({ children: row.map((cell) => tableCell(cell)) })),
            ],
          }),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toBuffer(doc));
}

function buildXlsx(info: string[], table: KisiTable) {
  const sheet = xlsx.utils.aoa_to_sheet([
    ...info.map((line) => [safeCell(line)]),
    [],
    table.headers,
    ...table.rows.map((row) => row.map(safeCell)),
  ]);
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, sheet, "Kisi-kisi");
  return new Uint8Array(xlsx.write(workbook, { bookType: "xlsx", type: "buffer" }));
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/quiz/[id]/kisi-kisi/[kisiId]/export">) {
  try {
    const { id, kisiId } = await ctx.params;
    const owner = await requireQuizOwner(request, id);
    if (!owner.ok) return owner.response;

    const fileType = request.nextUrl.searchParams.get("format");
    if (fileType !== "docx" && fileType !== "xlsx") {
      return NextResponse.json({ error: "Pilih unduhan Word atau Excel." }, { status: 400 });
    }
    if (!UUID_RE.test(kisiId)) return NextResponse.json({ error: "Kisi-kisi tidak ditemukan" }, { status: 404 });

    const { data } = await supabaseServer
      .from("kisi_kisi")
      .select("format, isi")
      .eq("kuis_id", owner.kuis.kuis_id)
      .eq("public_id", kisiId)
      .maybeSingle();
    const isi = parseKisiIsi(data?.isi);
    if (!data || !isi || !isKisiFormat(data.format)) {
      return NextResponse.json({ error: "Kisi-kisi tidak ditemukan" }, { status: 404 });
    }

    const kuis = owner.kuis;
    const title = `Kisi-kisi ${kuis.judul}`;
    const info = [
      `Guru: ${owner.user.nama}`,
      `Jumlah soal: ${isi.soal.length}`,
      `Tingkat kesulitan: ${DIFFICULTY_LABELS[kuis.tingkat_kesulitan] ?? kuis.tingkat_kesulitan}`,
      `Format: ${KISI_FORMAT_LABELS[data.format].title}`,
    ];
    const table = buildKisiTable(isi, data.format);
    const safeTitle = kuis.judul.replace(/[^a-zA-Z0-9_-]/g, "_");

    if (fileType === "docx") {
      return new NextResponse(await buildDocx(title, info, table), {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="Kisi-kisi_${safeTitle}.docx"`,
        },
      });
    }

    return new NextResponse(buildXlsx([title, ...info], table), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Kisi-kisi_${safeTitle}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("Export kisi-kisi error:", error);
    return NextResponse.json({ error: "Kisi-kisi belum bisa diunduh. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
