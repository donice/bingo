'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { Download, Printer } from 'lucide-react';
import { GoBack } from '@/components/go-back';
import { chunk, eventName, qrEntries, type QrEntry } from '@/lib/players';

const PER_PAGE = 10;

function QrCell({ entry, url }: { entry: QrEntry; url: string }) {
  return (
    <div className="flex min-h-0 flex-col items-center justify-center rounded-[2mm] border-[0.4mm] border-black px-[2mm] py-[2.5mm] text-center">
      <QRCodeSVG
        value={url}
        size={128}
        level="M"
        marginSize={1}
        bgColor="#ffffff"
        fgColor="#000000"
        style={{ width: '32mm', height: '32mm', flexShrink: 0 }}
      />
      <div className="mt-[2mm] max-w-full break-words text-[3.4mm] font-bold leading-tight text-black">
        {entry.name}
      </div>
      <div className="text-[3mm] tracking-[0.25em] text-black/70">
        {entry.code}
      </div>
    </div>
  );
}

function QrSheet({
  entries,
  pageIndex,
  pageCount,
  origin,
  sheetRef,
}: {
  entries: QrEntry[];
  pageIndex: number;
  pageCount: number;
  origin: string;
  sheetRef: (el: HTMLDivElement | null) => void;
}) {
  const cells = Array.from({ length: PER_PAGE }, (_, i) => entries[i]);

  return (
    <div
      ref={sheetRef}
      className="qr-sheet flex w-[210mm] flex-col bg-white p-[8mm] text-black"
      style={{ height: '297mm' }}
    >
      <div className="flex items-end justify-between border-b-[0.4mm] border-black pb-[2mm]">
        <div className="text-[4mm] font-bold uppercase tracking-[0.2em]">
          {eventName}
        </div>
        <div className="text-[3mm] uppercase tracking-[0.2em] text-black/60">
          Scan to open your games page
        </div>
      </div>

      <div className="mt-[3mm] grid min-h-0 flex-1 grid-cols-2 grid-rows-5 gap-[3mm]">
        {cells.map((entry, i) =>
          entry ? (
            <QrCell
              key={`${entry.code}-${i}`}
              entry={entry}
              url={origin + entry.path}
            />
          ) : (
            <div key={`empty-${i}`} aria-hidden />
          ),
        )}
      </div>

      <div className="mt-[3mm] flex items-center justify-between border-t-[0.4mm] border-black pt-[2mm] text-[3mm] uppercase tracking-[0.2em] text-black/60">
        <span>{new Set(entries.map((e) => e.code)).size} codes</span>
        <span>
          Page {pageIndex + 1} of {pageCount}
        </span>
      </div>
    </div>
  );
}

export default function QrPage() {
  const [origin, setOrigin] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const sheetRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pages = chunk(qrEntries, PER_PAGE);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  async function downloadSheet(index: number) {
    const node = sheetRefs.current[index];
    if (!node) return;
    setBusy(index);
    try {
      const dataUrl = await toPng(node, {
        backgroundColor: '#ffffff',
        pixelRatio: 3,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `${eventName}-qr-page-${index + 1}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(null);
    }
  }

  async function downloadAll() {
    for (let i = 0; i < pages.length; i += 1) {
      await downloadSheet(i);
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  return (
    <div className="min-h-screen bg-purple-600/20 print:min-h-0 print:bg-white">
      <main className="mx-auto max-w-[240mm] px-4 pb-16 pt-6 print:max-w-none print:p-0">
        <div className="no-print">
          <GoBack fallback="/" />
        </div>

        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-normal text-purple-950">
              QR codes
            </h1>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              {qrEntries.length} codes · {pages.length} A4{' '}
              {pages.length === 1 ? 'page' : 'pages'} · 10 per page
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadAll}
              disabled={busy !== null}
              className="inline-flex items-center gap-2 rounded-xl border-4 border-black bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {busy !== null ? 'Working…' : 'Download all PNGs'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border-4 border-black bg-white px-4 py-2.5 text-sm font-bold text-black transition-transform active:scale-[0.98]"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div>
          {pages.map((entries, i) => (
            <div
              key={i}
              className="qr-page mx-auto mb-8 shadow-xl print:mb-0 print:shadow-none"
            >
              <QrSheet
                entries={entries}
                pageIndex={i}
                pageCount={pages.length}
                origin={origin}
                sheetRef={(el) => {
                  sheetRefs.current[i] = el;
                }}
              />
              <div className="no-print mt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => downloadSheet(i)}
                  disabled={busy !== null}
                  className="inline-flex items-center gap-2 rounded-xl border-4 border-black bg-white px-4 py-2 text-sm font-bold text-black transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  {busy === i ? 'Downloading…' : `Download page ${i + 1}`}
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
