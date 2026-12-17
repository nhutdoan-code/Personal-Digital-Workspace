import { FileQuestion } from 'lucide-react'
import { ButtonLink, EmptyState } from '@/components/ui'

export default function NotFoundWs({ what = 'Trang này không tồn tại.' }: { what?: string }) {
  return <EmptyState icon={<FileQuestion size={28} />} title="Không tìm thấy" body={what} action={<ButtonLink to="/w">Về Home</ButtonLink>} />
}
