import { Font, pdf } from '@react-pdf/renderer';
import regular from '@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url';
import bold from '@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf?url';
import type { ResumeContent } from '../../lib/resumeBuilder';
import ResumePdf, { RESUME_FONT_FAMILY } from './ResumePdf';

Font.register({
  family: RESUME_FONT_FAMILY,
  fonts: [
    { src: regular, fontWeight: 400 },
    { src: bold, fontWeight: 700 },
  ],
});

export async function downloadResumePdf(content: ResumeContent): Promise<void> {
  const blob = await pdf(<ResumePdf content={content} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const name = content.name.normalize().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  link.href = url;
  link.download = (name || 'Karyaply') + '-Resume.pdf';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
