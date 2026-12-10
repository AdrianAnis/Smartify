import type { VisualKind } from "./content";

const students = [
  { name: "Aisyah R.", progress: 100, status: "Selesai", score: "90" },
  { name: "Bima P.", progress: 80, status: "Mengerjakan", score: "-" },
  { name: "Citra N.", progress: 45, status: "Mengerjakan", score: "-" },
  { name: "Dimas A.", progress: 100, status: "Selesai", score: "72" },
];

const results = [
  { name: "Aisyah R.", score: 90, passed: true },
  { name: "Dimas A.", score: 72, passed: true },
  { name: "Citra N.", score: 58, passed: false },
  { name: "Bima P.", score: 64, passed: false },
];

export function FeatureMockup({ kind }: { kind: VisualKind }) {
  if (kind === "upload") return <UploadMockup />;
  if (kind === "classroom") return <ClassroomMockup />;
  return <ResultMockup />;
}

export function HeroMockup() {
  return (
    <div className="lp-hero-mock" aria-label="Contoh tampilan dasbor kuis">
      <div className="lp-window-bar">
        <span>Kuis: Ekosistem &amp; interaksinya</span>
        <span className="lp-status">Berjalan</span>
      </div>
      <div className="lp-window-body">
        <div className="lp-stats">
          <div className="lp-stat">
            <span>Siswa bergabung</span>
            <strong>28 / 32</strong>
          </div>
          <div className="lp-stat">
            <span>Sudah selesai</span>
            <strong>21</strong>
          </div>
          <div className="lp-stat">
            <span>Rata-rata nilai</span>
            <strong>78</strong>
          </div>
        </div>
        <div className="lp-hero-list">
          {students.map((student) => (
            <div className="lp-hero-row" key={student.name}>
              <span>{student.name}</span>
              <div className="lp-bar">
                <i style={{ width: `${student.progress}%` }} />
              </div>
              <span className="lp-small">{student.status}</span>
            </div>
          ))}
        </div>
        <p className="lp-note">Contoh tampilan. Angka pada layar ini hanya ilustrasi.</p>
      </div>
    </div>
  );
}

export function UploadMockup() {
  return (
    <div className="landing-editor" aria-label="Contoh pembuatan soal dari materi">
      <div className="lp-window-bar">
        <span>Buat soal dari materi</span>
        <span className="lp-status">Selesai</span>
      </div>
      <div className="lp-window-body">
        <div className="lp-file">
          <div>
            <strong>bahan-ajar-ipa-kelas7.pdf</strong>
            <span>2,4 MB</span>
          </div>
          <div className="lp-bar"><i style={{ width: "100%" }} /></div>
        </div>
        <dl className="lp-kv">
          <div>
            <dt>Jumlah soal</dt>
            <dd>20 soal</dd>
          </div>
          <div>
            <dt>Bentuk</dt>
            <dd>12 pilihan ganda, 8 isian</dd>
          </div>
          <div>
            <dt>Tingkat</dt>
            <dd>Sedang</dd>
          </div>
        </dl>
        <p className="lp-note">Periksa dan edit setiap soal sebelum kuis dibagikan.</p>
      </div>
    </div>
  );
}

export function ClassroomMockup() {
  return (
    <div className="landing-classroom" aria-label="Contoh progres pengerjaan siswa">
      <div className="lp-window-bar">
        <span>Kuis IPA kelas 7</span>
        <span>28 / 32 siswa</span>
      </div>
      <div className="lp-window-body">
        {students.map((student) => (
          <div className="landing-student" key={student.name}>
            <span>{student.name}</span>
            <div>
              <i style={{ width: `${student.progress}%` }} />
            </div>
            <span className="lp-small">{student.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ResultMockup() {
  return (
    <div className="landing-result" aria-label="Contoh rekap nilai siswa">
      <div className="lp-window-bar">
        <span>Rekap nilai</span>
        <span>KKM 70</span>
      </div>
      <table className="lp-table">
        <thead>
          <tr>
            <th scope="col">Nama</th>
            <th scope="col">Nilai</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {results.map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td>{row.score}</td>
              <td>
                <span className={row.passed ? "lp-status" : "lp-status lp-status-muted"}>
                  {row.passed ? "Lulus" : "Remedial"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
