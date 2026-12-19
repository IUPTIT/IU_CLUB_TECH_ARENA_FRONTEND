'use client';

// Mỗi màn nạp riêng ở trình duyệt (dữ liệu lưu trên máy, Blockly) sau một cổng mở trang:
// màn nhẹ dùng khung chờ đúng bố cục, phòng làm bài dùng vòng quay.
import { lazy } from 'react';
import { apiEnabled } from './api/client';
import { useOpenTour } from './ArenaShell';
import { Gate } from './motion/Gate';
import { RequireContestant, RoundGate } from './components/RoundGate';
import {
  AdminSkeleton,
  FormSkeleton,
  MapSkeleton,
  TableSkeleton,
  WorkspaceLoader,
} from './motion/skeletons';

const Register = lazy(() => import('./pages/HomeRegisterPage').then((m) => ({ default: m.HomeRegisterPage })));
const Dashboard = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const CampusMap = lazy(() => import('./pages/CampusMapPage').then((m) => ({ default: m.CampusMapPage })));
const Round1 = lazy(() => import('./pages/Round1StudioPage').then((m) => ({ default: m.Round1StudioPage })));
const Round2 = lazy(() => import('./pages/Round2DebugPage').then((m) => ({ default: m.Round2DebugPage })));
const Round3 = lazy(() => import('./pages/Round3ArenaPage').then((m) => ({ default: m.Round3ArenaPage })));
const Career = lazy(() => import('./pages/CareerExplorePage').then((m) => ({ default: m.CareerExplorePage })));
const Practice = lazy(() => import('./pages/PracticePage').then((m) => ({ default: m.PracticePage })));
const Rankings = lazy(() => import('./pages/RankingsAdminPage').then((m) => ({ default: m.RankingsAdminPage })));
const Admin = lazy(() => import('./pages/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage })));
// Có máy chủ thì dùng khu quản trị thật; không có thì giữ bản chạy thử trên trình duyệt.
const StaffConsole = lazy(() => import('./pages/StaffConsolePage').then((m) => ({ default: m.StaffConsolePage })));

export function RegisterScreen() {
  return (
    <Gate skeleton={<FormSkeleton />}>
      <Register />
    </Gate>
  );
}

export function DashboardScreen() {
  return (
    <Gate skeleton={<MapSkeleton />}>
      <RequireContestant>
        <Dashboard />
      </RequireContestant>
    </Gate>
  );
}

export function CampusMapScreen() {
  const openTour = useOpenTour();
  return (
    <Gate skeleton={<MapSkeleton />}>
      <RequireContestant>
        <CampusMap onOpenTour={openTour} />
      </RequireContestant>
    </Gate>
  );
}

export function Round1Screen() {
  return (
    <Gate minMs={900} skeleton={<WorkspaceLoader title="Đang mở xưởng khối lệnh" sub="Vòng 1 · Thắp Sáng Sân Trường" />}>
      <RequireContestant>
        <RoundGate round={1}>
          <Round1 />
        </RoundGate>
      </RequireContestant>
    </Gate>
  );
}

export function Round2Screen() {
  return (
    <Gate minMs={900} skeleton={<WorkspaceLoader title="Đang mở phòng gỡ lỗi" sub="Vòng 2 · Săn Bóng Ma 0 Giờ" />}>
      <RequireContestant>
        <RoundGate round={2}>
          <Round2 />
        </RoundGate>
      </RequireContestant>
    </Gate>
  );
}

export function Round3Screen() {
  return (
    <Gate minMs={900} skeleton={<WorkspaceLoader title="Đang mở đấu trường" sub="Vòng 3 · Đại Chiến Bộ Não" />}>
      <RequireContestant>
        <RoundGate round={3}>
          <Round3 />
        </RoundGate>
      </RequireContestant>
    </Gate>
  );
}

export function CareerScreen() {
  return (
    <Gate skeleton={<TableSkeleton />}>
      <Career />
    </Gate>
  );
}

export function PracticeScreen() {
  return (
    <Gate skeleton={<TableSkeleton />}>
      <Practice />
    </Gate>
  );
}

export function RankingsScreen() {
  return (
    <Gate skeleton={<TableSkeleton />}>
      <Rankings />
    </Gate>
  );
}

export function AdminScreen() {
  return (
    <Gate skeleton={<AdminSkeleton />}>
      {apiEnabled ? <StaffConsole /> : <Admin />}
    </Gate>
  );
}
