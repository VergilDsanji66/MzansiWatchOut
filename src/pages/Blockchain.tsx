import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheckIcon, ArrowPathIcon, CheckCircleIcon, XCircleIcon, DocumentTextIcon, LinkIcon, DocumentDuplicateIcon, PhotoIcon } from '@heroicons/react/24/outline';

type MediaItem = {
  fileName: string;
  fileType: string;
  mimeType: string;
  fileSize: number;
  fileUrl: string;
  uploadTimestamp: string;
};

type LocationDetails = {
  locationText?: string;
  locationSource?: string;
  locationTimestamp?: string;
};

type Block = {
  index: number;
  timestamp: number | string;
  data: any;
  previousHash: string;
  hash: string;
  media?: MediaItem[];
  locationDetails?: LocationDetails;
};

const API_BASE_URL = 'http://localhost:3000';

function classNames(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

const formatDate = (ts: number | string) => {
  const d = typeof ts === 'number' ? new Date(ts) : new Date(Number(ts) || ts);
  return isNaN(d.getTime()) ? '-' : d.toLocaleString();
};

const short = (s?: string, len = 10) => (s ? `${s.slice(0, len)}…${s.slice(-len)}` : '-');

const formatFileSize = (bytes?: number) => {
  if (!bytes || bytes <= 0) return '-';
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
};

const Blockchain: React.FC = () => {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [tamperedCount, setTamperedCount] = useState<number>(0);
  const [tamperedSet, setTamperedSet] = useState<Set<number>>(new Set());

  const total = blocks.length;

  const loadBlockchain = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/chain?includeMedia=true`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const chain: Block[] = Array.isArray(json) ? json : json.chain;
      setBlocks(chain || []);
    } catch (e) {
      console.error('Failed to load blockchain:', e);
    } finally {
      setLoading(false);
    }
  };

  const verifyBlockchain = async () => {
    try {
      setVerifying(true);
      const res = await fetch(`${API_BASE_URL}/verify`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setIsValid(!!json.isValid);
      setTamperedCount(Number(json.tamperedBlocks || 0));
      const indices: number[] = Array.isArray(json?.details?.tamperedBlocks)
        ? json.details.tamperedBlocks.map((t: any) => Number(t.blockIndex)).filter((n: number) => !isNaN(n))
        : [];
      setTamperedSet(new Set(indices));
    } catch (e) {
      console.error('Failed to verify blockchain:', e);
      setIsValid(null);
      setTamperedCount(0);
      setTamperedSet(new Set());
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    loadBlockchain();
  }, []);

  const stats = useMemo(() => ({ total }), [total]);

  return (
    <div className="bg-white min-h-screen">
      {/* Hero/Header */}
      <section className="relative py-12 px-6 border-b border-gray-200">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <ShieldCheckIcon className="w-8 h-8 text-gray-600" />
            <h1 className="text-3xl sm:text-4xl font-bold text-black">SafeLedger — Public Blockchain</h1>
          </div>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Tamper-evident safety reports recorded on-chain. View blocks, verify integrity, and inspect media.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={loadBlockchain}
              className={classNames(
                'inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-semibold transition',
                'bg-black text-white hover:bg-gray-800',
                loading && 'opacity-70 cursor-not-allowed'
              )}
              disabled={loading}
            >
              <ArrowPathIcon className={classNames('w-5 h-5', loading && 'animate-spin')} />
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
            <button
              onClick={verifyBlockchain}
              className={classNames(
                'inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-semibold transition',
                'bg-gray-100 text-black hover:bg-gray-200',
                verifying && 'opacity-70 cursor-not-allowed'
              )}
              disabled={verifying}
            >
              <LinkIcon className={classNames('w-5 h-5', verifying && 'animate-pulse')} />
              {verifying ? 'Verifying…' : 'Verify Chain'}
            </button>
          </div>
        </div>
        {/* subtle bg */}
        <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-10 w-24 h-24 bg-gray-100 rounded-full opacity-20" />
          <div className="absolute bottom-10 right-10 w-20 h-20 bg-gray-200 rounded-full opacity-20" />
          <div className="absolute top-1/2 left-1/4 w-14 h-14 bg-gray-300 rounded-full opacity-20" />
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white text-black rounded-xl shadow-sm p-6 text-center border border-gray-200 hover:shadow-md transition">
            <DocumentTextIcon className="w-10 h-10 mx-auto mb-2 text-gray-600" />
            <div className="text-3xl font-bold">{stats.total}</div>
            <div className="text-gray-600">Blocks</div>
          </div>
          <div className="bg-white text-black rounded-xl shadow-sm p-6 text-center border border-gray-200 hover:shadow-md transition">
            {isValid === true ? (
              <CheckCircleIcon className="w-10 h-10 mx-auto mb-2 text-green-600" />
            ) : isValid === false ? (
              <XCircleIcon className="w-10 h-10 mx-auto mb-2 text-red-600" />
            ) : (
              <ShieldCheckIcon className="w-10 h-10 mx-auto mb-2 text-gray-600" />
            )}
            <div className="text-3xl font-bold">
              {isValid === null ? '-' : isValid ? 'Valid' : 'Invalid'}
            </div>
            <div className="text-gray-600">Chain Integrity</div>
          </div>
          <div className="bg-white text-black rounded-xl shadow-sm p-6 text-center border border-gray-200 hover:shadow-md transition">
            <XCircleIcon className="w-10 h-10 mx-auto mb-2 text-gray-600" />
            <div className="text-3xl font-bold">{tamperedCount}</div>
            <div className="text-gray-600">Tampered Blocks</div>
          </div>
        </div>
      </section>

      {/* Blocks list - outlined thicker boxes and always show media when present */}
      <section className="py-6 px-6">
        <div className="max-w-4xl mx-auto">
          <ul className="">
            {blocks.map((b, i) => {
              const isGenesis = b.index === 0;
              const type = b?.data?.reportType || (isGenesis ? 'Genesis' : 'Incident');
              const locationText = b.locationDetails?.locationText || b?.data?.location;
              const tampered = tamperedSet.has(b.index);
              const isFirst = i === 0;

              return (
                <li
                  key={b.hash + b.index}
                  className={classNames(
                    'p-5 transition transition-shadow border rounded-lg bg-white shadow-md hover:shadow-lg',
                    tampered ? 'bg-red-50 border-red-500' : 'border-gray-400 hover:border-gray-500',
                    !isFirst && 'border-t-0'
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Block #{b.index}</span>
                      {isValid !== null && (
                        tampered ? (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-red-600 text-white">Tampered</span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-600 text-white">Verified</span>
                        )
                      )}
                    </div>
                    <span className={
                      isGenesis ? 'text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700' : 'text-xs px-2 py-0.5 rounded-full bg-black text-white'
                    }>
                      {type}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mb-2">{formatDate(b.timestamp)}</div>

                  {locationText && (
                    <div className="text-gray-700 mb-1">
                      <span className="text-xs text-gray-500">Location:</span>
                      <div className="text-sm">{locationText}</div>
                    </div>
                  )}

                  {b?.data?.description && (
                    <p className="text-gray-700 text-sm mb-2">{b.data.description}</p>
                  )}

                  <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Hash:</span>
                      <span className="font-mono break-all">{short(b.hash, 12)}</span>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText?.(b.hash)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-100"
                        title="Copy full hash"
                      >
                        <DocumentDuplicateIcon className="w-3.5 h-3.5" />
                        Copy
                      </button>
                    </div>
                    {!isGenesis && (
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Prev:</span>
                        <span className="font-mono break-all">{short(b.previousHash, 12)}</span>
                      </div>
                    )}
                  </div>

                  {(b.media?.length || 0) > 0 && (
                    <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/70 p-3 shadow-inner">
                      <div className="flex items-center gap-2 text-xs font-medium text-blue-800 mb-2">
                        <PhotoIcon className="w-4 h-4 text-blue-600" />
                        <span>Media files ({b.media!.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {b.media!.map((m, i) => (
                          <div key={m.fileUrl + i} className="inline-flex items-center gap-2 rounded-full border border-blue-300 bg-white px-3 py-1 shadow-sm">
                            <DocumentTextIcon className="w-4 h-4 text-blue-600" />
                            <span className="text-sm text-black">{m.fileName || 'file'}</span>
                            <span className="text-xs text-gray-500">{formatFileSize(m.fileSize)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}

            {blocks.length === 0 && (
              <li className="p-6 text-center text-gray-600 border border-dashed border-gray-400 rounded-lg bg-white shadow-md">No blocks found.</li>
            )}
          </ul>
        </div>
      </section>
    </div>
  );
};

export default Blockchain;
