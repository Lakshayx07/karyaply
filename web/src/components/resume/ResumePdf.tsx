import { Document, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { ResumeContent } from '../../lib/resumeBuilder';

export const RESUME_FONT_FAMILY = 'Karyaply Inter';

const styles = StyleSheet.create({
  page: {
    fontFamily: RESUME_FONT_FAMILY,
    color: '#141b26',
    fontSize: 10,
    lineHeight: 1.35,
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 43,
  },
  header: { marginBottom: 12 },
  name: { fontSize: 26, fontWeight: 700, lineHeight: 1.13, marginBottom: 5 },
  contact: { fontSize: 9, color: '#384254' },
  links: { fontSize: 8.75, marginTop: 4, color: '#25364c' },
  link: { color: '#25364c', textDecoration: 'underline' },
  section: {
    fontSize: 9.5,
    fontWeight: 700,
    borderBottomWidth: 0.6,
    borderBottomColor: '#7c8590',
    paddingBottom: 3,
    marginTop: 10,
    marginBottom: 5,
  },
  entry: { marginBottom: 7 },
  entryTitle: { fontWeight: 700, fontSize: 10.25, flexGrow: 1, flexShrink: 1 },
  entryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  dates: { textAlign: 'right', flexShrink: 0, maxWidth: '42%', fontSize: 9, color: '#384254' },
  entryMeta: { color: '#384254', fontSize: 9, marginTop: 1.5 },
  bulletRow: { flexDirection: 'row', marginTop: 2.25, paddingLeft: 2 },
  bulletMark: { marginRight: 6 },
  bulletText: { flex: 1 },
  pageNumber: { position: 'absolute', bottom: 21, right: 43, color: '#526173', fontSize: 8 },
});

export default function ResumePdf({ content }: { content: ResumeContent }) {
  return (
    <Document title={content.name + ' — Resume'} author={content.name} creator="Karyaply">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} wrap={false}>
          <Text style={styles.name}>{content.name}</Text>
          <Text style={styles.contact}>{content.contact}</Text>
          {content.links.length > 0 && (
            <Text style={styles.links}>
              {content.links.map((link, index) => (
                <Text key={index}>
                  {index > 0 ? '  |  ' : ''}
                  <Link src={link.url} style={styles.link}>{link.label}</Link>
                </Text>
              ))}
            </Text>
          )}
        </View>
        {content.sections.map((section) => (
          <View key={section.title}>
            <Text style={styles.section} minPresenceAhead={34}>{section.title.toUpperCase()}</Text>
            {section.text && <Text orphans={2} widows={2}>{section.text}</Text>}
            {section.lines && <PdfPoints lines={section.lines} />}
            {section.entries?.map((entry, index) => (
              <View key={index} style={styles.entry}>
                <View wrap={false} minPresenceAhead={entry.points.length ? 16 : 0}>
                  <View style={styles.entryRow}>
                    <Text style={styles.entryTitle}>{entry.title}</Text>
                    {entry.dates ? <Text style={styles.dates}>{entry.dates}</Text> : null}
                  </View>
                  {entry.context ? <Text style={styles.entryMeta}>{entry.context}</Text> : null}
                  {entry.link && (
                    <Text style={styles.entryMeta}><Link src={entry.link.url} style={styles.link}>{entry.link.label}</Link></Text>
                  )}
                </View>
                <PdfPoints lines={entry.points} />
              </View>
            ))}
          </View>
        ))}
        <Text
          fixed
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => totalPages > 1 ? pageNumber + ' / ' + totalPages : ''}
        />
      </Page>
    </Document>
  );
}

function PdfPoints({ lines }: { lines: string[] }) {
  return lines.map((line, index) => (
    <View key={index} style={styles.bulletRow} wrap={false}>
      <Text style={styles.bulletMark}>•</Text>
      <Text style={styles.bulletText}>{line}</Text>
    </View>
  ));
}
