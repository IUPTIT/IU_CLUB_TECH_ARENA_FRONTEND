import type { AgeGateStatus, ContestantProfile } from '../types';

export interface AgeComplianceResult {
  age: number;
  status: AgeGateStatus;
  canEnterContest: boolean;
  requiresParentApproval: boolean;
  requiresGuardianForAward: boolean;
  autoDeleteAfterHours: number | null;
  noticeText: string;
}

/**
 * Tính tuổi chính xác theo ngày sinh (YYYY-MM-DD) tại mốc tham chiếu (mặc định 2027-01-01 - ngày mở ĐK)
 * và phân luồng tuân thủ Luật Trẻ em 102/2016/QH13 & Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15.
 */
export function evaluateAgeCompliance(
  dobIso: string,
  referenceDateIso = '2027-01-01',
  parentConsentApproved = false
): AgeComplianceResult {
  const dob = new Date(`${dobIso}T00:00:00Z`);
  const ref = new Date(`${referenceDateIso}T00:00:00Z`);

  if (Number.isNaN(dob.getTime())) {
    return {
      age: 0,
      status: 'PENDING_PARENT_CONSENT',
      canEnterContest: false,
      requiresParentApproval: true,
      requiresGuardianForAward: true,
      autoDeleteAfterHours: 168,
      noticeText: 'Ngày sinh không hợp lệ.',
    };
  }

  let age = ref.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = ref.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && ref.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }

  if (age < 16) {
    if (parentConsentApproved) {
      return {
        age,
        status: 'ACTIVE',
        canEnterContest: true,
        requiresParentApproval: true,
        requiresGuardianForAward: true,
        autoDeleteAfterHours: null,
        noticeText:
          'Phụ huynh/người giám hộ đã xác nhận đồng ý theo Điều 2 (Luật 91/2025/QH15). Tài khoản được phép vào phòng Lab và Đêm Đấu trường.',
      };
    }
    return {
      age,
      status: 'PENDING_PARENT_CONSENT',
      canEnterContest: false,
      requiresParentApproval: true,
      requiresGuardianForAward: true,
      autoDeleteAfterHours: 168, // 7 ngày
      noticeText:
        'Thí sinh dưới 16 tuổi: cần phụ huynh/người giám hộ xác nhận đồng ý trước khi vào Đêm Đấu trường. Hồ sơ chờ duyệt quá 07 ngày (168 giờ) sẽ tự động xóa theo Luật 91/2025/QH15.',
    };
  }

  if (age < 18) {
    return {
      age,
      status: 'GUARDIAN_AWARD_NOTICE',
      canEnterContest: true,
      requiresParentApproval: false,
      requiresGuardianForAward: true,
      autoDeleteAfterHours: null,
      noticeText:
        'Thí sinh từ đủ 16 đến dưới 18 tuổi: được tham gia Lab và Đêm Đấu trường bình thường; cần người đại diện xác nhận trước khi công khai hình ảnh hoặc nhận thưởng.',
    };
  }

  return {
    age,
    status: 'ACTIVE',
    canEnterContest: true,
    requiresParentApproval: false,
    requiresGuardianForAward: false,
    autoDeleteAfterHours: null,
    noticeText: 'Tài khoản đủ 18 tuổi, hợp lệ đầy đủ theo Thể lệ cuộc thi.',
  };
}

/**
 * Loại bỏ tuyệt đối SĐT Zalo, email, ngày sinh trước khi hiển thị công khai trên BXH hoặc trang tra cứu.
 */
export function sanitizePublicContestant(profile: ContestantProfile) {
  return {
    id: profile.id,
    displayName: profile.nickname ? `${profile.fullName} (${profile.nickname})` : profile.fullName,
    fullName: profile.fullName,
    schoolName: profile.schoolName,
    gradeClass: `Khối ${profile.grade} · Lớp ${profile.className}`,
    companion: profile.companion,
  };
}
