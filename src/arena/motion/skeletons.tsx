'use client';

// Xương của #439 xếp theo đúng bố cục từng màn, để lúc nội dung hiện ra không có gì nhảy chỗ.
import React from 'react';
import { OrbitLoader } from './OrbitLoader';

const Bone = ({ className, style }: { className?: string; style?: React.CSSProperties }) => (
  <i className={className} style={style} />
);
const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">{children}</div>
);
const Head = () => (
  <div className="space-y-3">
    <Bone className="h-8 w-64 max-w-full" />
    <Bone className="h-4 w-[34rem] max-w-full" />
  </div>
);
const Box = ({ children, className = '' }: { children?: React.ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}>{children}</div>
);
const Fields = ({ n }: { n: number }) => (
  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="space-y-2">
        <Bone className="h-3.5 w-24" />
        <Bone className="h-10 w-full" style={{ borderRadius: 12 }} />
      </div>
    ))}
  </div>
);

export function FormSkeleton() {
  return (
    <Shell>
      <Head />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Box><Bone className="h-5 w-40" /><Fields n={4} /></Box>
          <Box><Bone className="h-5 w-32" /><Fields n={4} /></Box>
          <Box><Bone className="h-5 w-44" /><Fields n={2} /></Box>
        </div>
        <div className="space-y-4 lg:col-span-4">
          <Box>
            <Bone className="h-5 w-40" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="mt-4 flex items-center justify-between">
                <Bone className="h-3.5 w-20" />
                <Bone className="h-6 w-24" />
              </div>
            ))}
          </Box>
          <Box>
            <Bone className="h-5 w-28" />
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="mt-4 space-y-2">
                <Bone className="h-3.5 w-32" />
                <Bone className="h-3 w-44" />
              </div>
            ))}
          </Box>
        </div>
      </div>
    </Shell>
  );
}

export function MapSkeleton() {
  return (
    <Shell>
      <Head />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Box key={i}><Bone className="h-3 w-20" /><Bone className="mt-3 h-7 w-16" /></Box>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Box className="lg:col-span-8">
          <Bone className="h-5 w-44" />
          <Bone className="mt-5 h-[420px] w-full" style={{ borderRadius: 16 }} />
        </Box>
        <div className="space-y-4 lg:col-span-4">
          <Box>
            <Bone className="h-5 w-32" />
            <div className="mt-4 grid grid-cols-5 gap-2">
              {Array.from({ length: 15 }, (_, i) => <Bone key={i} className="h-9" />)}
            </div>
          </Box>
          <Box><Bone className="h-5 w-40" /><Bone className="mt-4 h-28 w-full" style={{ borderRadius: 14 }} /></Box>
        </div>
      </div>
    </Shell>
  );
}

export function TableSkeleton() {
  return (
    <Shell>
      <Head />
      <Bone className="h-10 w-96 max-w-full" style={{ borderRadius: 12 }} />
      <Box>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Bone key={i} className="h-10" style={{ borderRadius: 12 }} />)}
        </div>
      </Box>
      <Box>
        <Bone className="h-5 w-36" />
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="mt-5 flex items-center gap-4">
            <Bone className="h-4 w-6" />
            <Bone className="h-4 w-40" />
            <Bone className="hidden h-4 flex-1 sm:block" />
            <Bone className="h-4 w-12" />
            <Bone className="h-6 w-28" />
          </div>
        ))}
      </Box>
    </Shell>
  );
}

export function AdminSkeleton() {
  return (
    <Shell>
      <Head />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Box key={i}><Bone className="h-3 w-24" /><Bone className="mt-3 h-7 w-14" /></Box>
        ))}
      </div>
      {[0, 1].map((k) => (
        <Box key={k}>
          <Bone className="h-5 w-40" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="mt-5 flex items-center justify-between gap-4">
              <div className="flex-1 space-y-2"><Bone className="h-4 w-48" /><Bone className="h-3 w-full max-w-md" /></div>
              <Bone className="h-10 w-28" style={{ borderRadius: 12 }} />
            </div>
          ))}
        </Box>
      ))}
    </Shell>
  );
}

/** Phòng làm bài nạp nặng (Blockly, bộ chấm) nên dùng vòng quay thay cho xương. */
export function WorkspaceLoader({ title, sub }: { title: string; sub: string }) {
  return (
    <Shell>
      <div className="flex min-h-[70vh] items-center justify-center rounded-2xl border border-slate-200 bg-white">
        <OrbitLoader title={title} sub={sub} />
      </div>
    </Shell>
  );
}
