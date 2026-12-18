import { FAQ } from "@/lib/arena";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const ORGANIZER = {
  "@type": "Organization",
  name: "Viện Khoa học Kỹ thuật Bưu điện (RIPT) – Học viện Công nghệ Bưu chính Viễn thông",
  url: SITE_URL,
};

const round = (name: string, date: string) => ({
  "@type": "EducationEvent",
  name,
  startDate: `${date}T20:00:00+07:00`,
  endDate: `${date}T21:30:00+07:00`,
  eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
  location: { "@type": "VirtualLocation", url: SITE_URL },
});

const DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "vi",
  },
  {
    "@context": "https://schema.org",
    "@type": "EducationEvent",
    name: "RIPT Tech Arena 2026–2027: Giải cứu Trường Thông Minh",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    inLanguage: "vi",
    startDate: "2027-01-17T20:00:00+07:00",
    endDate: "2027-02-28T21:30:00+07:00",
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: SITE_URL },
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "VND", url: `${SITE_URL}/dang-ky`, availability: "https://schema.org/InStock" },
    audience: { "@type": "EducationalAudience", educationalRole: "student", audienceType: "Học sinh lớp 10, 11, 12" },
    organizer: ORGANIZER,
    subEvent: [
      round("Vòng 1 · Thắp Sáng Sân Trường", "2027-01-17"),
      round("Vòng 2 · Săn Bóng Ma 0 Giờ", "2027-01-31"),
      round("Vòng 3 · Đại Chiến Bộ Não", "2027-02-28"),
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  },
];

/** Dữ liệu có cấu trúc cho máy tìm kiếm: trang web, sự kiện cuộc thi với ba vòng, và các câu hỏi thường gặp. */
export function StructuredData() {
  return (
    <>
      {DATA.map((item) => (
        <script
          key={item["@type"]}
          type="application/ld+json"
          // Nội dung do chính mã nguồn tạo ra; đổi "<" để không thể đóng thẻ script từ bên trong.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
