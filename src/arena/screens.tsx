'use client';

// Mỗi màn nạp riêng ở trình duyệt (dữ liệu lưu trên máy, Blockly) sau một cổng mở trang:
// màn nhẹ dùng khung chờ đúng bố cục, phòng làm bài dùng vòng quay.
import { lazy } from 'react';
import { useOpenTour } from './ArenaShell';
import { Gate } from './motion/Gate';
import {
  AdminSkeleton,
  FormSkeleton,
  MapSkeleton,
  TableSkeleton,
  WorkspaceLoader,
} from './motion/skeletons';

const Register = lazy(() => import('./pages/HomeRegisterPage').then((m) => ({ default: m.HomeRegisterPage })));
const CampusMap = lazy(() => import('./pages/CampusMapPage').then((m) => ({ default: m.CampusMapPage })));

export function RegisterScreen() {
  return (
    <Gate skeleton={<FormSkeleton />}>
      <Register />
    </Gate>
  );
}

export function CampusMapScreen() {
  const openTour = useOpenTour();
  return (
    <Gate skeleton={<MapSkeleton />}>
      <CampusMap onOpenTour={openTour} />
    </Gate>
  );
}
