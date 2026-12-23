'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Page, PageHeader, Segmented, buttonClass } from '../ui';
import { useArena } from '../context/ArenaContext';
import { AppealsSection } from './rankings/AppealsSection';
import { CertificateSection } from './rankings/CertificateSection';
import { LeaderboardsSection } from './rankings/LeaderboardsSection';
import { OutreachSection } from './rankings/OutreachSection';

type SubTab = 'leaderboards' | 'outreach' | 'appeals' | 'certificate';

export const RankingsAdminPage: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('leaderboards');
  const isAdmin = useArena().state.role === 'admin';

  useEffect(() => {
    // Quét mã QR trên chứng nhận sẽ mở thẳng mục tra cứu.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).has('cert')) setSubTab('certificate');
  }, []);

  return (
    <Page className="fx-rise">
      <PageHeader
        title="Bảng xếp hạng"
        description="Bảng Vòng tính lại từ đầu sau mỗi vòng, Bảng Toàn mùa cộng điểm Code của cả ba đêm thi. Bảng chỉ hiện biệt danh (hoặc mã dự thi), trường và khối lớp; không hiện họ tên, số điện thoại, email hay ngày sinh."
        // Lối sang khu quản trị chỉ hiện khi đang đăng nhập bằng tài khoản Ban Tổ chức.
        actions={
          isAdmin ? (
            <Link href="/quan-tri" data-testid="rankings-subtab-admin" className={buttonClass('outline', 'sm')}>
              Mở khu quản trị
            </Link>
          ) : undefined
        }
      />

      <Segmented<SubTab>
        label="Các mục của trang xếp hạng"
        value={subTab}
        onChange={setSubTab}
        options={[
          { value: 'leaderboards', label: 'Bảng xếp hạng', testId: 'rankings-subtab-leaderboards' },
          { value: 'outreach', label: 'Lan tỏa', testId: 'rankings-subtab-outreach' },
          { value: 'appeals', label: 'Khiếu nại', testId: 'rankings-subtab-appeals' },
          { value: 'certificate', label: 'Tra cứu chứng nhận', testId: 'rankings-subtab-certificate' },
        ]}
      />

      {/* Giữ cả bốn mục trong cây để chuyển mục không làm mất nội dung đang nhập. */}
      <div hidden={subTab !== 'leaderboards'}>
        <LeaderboardsSection />
      </div>
      <div hidden={subTab !== 'outreach'}>
        <OutreachSection />
      </div>
      <div hidden={subTab !== 'appeals'}>
        <AppealsSection />
      </div>
      <div hidden={subTab !== 'certificate'}>
        <CertificateSection />
      </div>
    </Page>
  );
};
