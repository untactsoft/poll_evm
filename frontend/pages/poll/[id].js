// [id].js - poll/[id] 동적 라우트. poll ID에 따라 PollDetail 컴포넌트를 로드하여 투표 상세 정보 표시.
import dynamic from "next/dynamic";

const PollDetail = dynamic(() => import("../../components/PollDetail"), { ssr: false });

export default function PollPage() {
  const router = useRouter();
  const { id } = router.query;

  if (!id) return <div>페이지 ID를 불러오는 중...</div>;

  return <PollDetail id={id} />;
}
