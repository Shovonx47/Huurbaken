import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Row,
  Column,
  Section,
  Text,
} from '@react-email/components';

export type NotificationFieldRow = {
  label: string;
  value: string;
};

export type LeadNotificationEmailProps = {
  lang: string;
  preview: string;
  eyebrow: string;
  heading: string;
  intro: string;
  rows: readonly NotificationFieldRow[];
  footerLegal: string;
};

const styles = {
  body: {
    backgroundColor: '#F5F1E8',
    color: '#10303A',
    fontFamily: "'Instrument Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    margin: '0',
    padding: '32px 16px',
  },
  container: {
    backgroundColor: '#ECE6D8',
    border: '1px solid #CFC8B8',
    borderRadius: '4px',
    margin: '0 auto',
    maxWidth: '620px',
    padding: '32px',
  },
  brandBar: {
    borderBottom: '1px solid #CFC8B8',
    marginBottom: '20px',
    paddingBottom: '12px',
  },
  brandText: {
    color: '#10303A',
    fontSize: '18px',
    fontWeight: '600',
    margin: '0',
  },
  eyebrow: {
    color: '#5B6B70',
    fontSize: '11px',
    fontWeight: '600',
    letterSpacing: '0.12em',
    margin: '0 0 8px 0',
    textTransform: 'uppercase' as const,
  },
  heading: {
    color: '#10303A',
    fontFamily: "Georgia, 'Times New Roman', serif",
    fontSize: '26px',
    fontWeight: '400',
    lineHeight: '1.25',
    margin: '0 0 12px 0',
  },
  intro: {
    color: '#1C4452',
    fontSize: '15px',
    lineHeight: '1.55',
    margin: '0 0 24px 0',
  },
  tableWrap: {
    backgroundColor: '#F5F1E8',
    border: '1px solid #CFC8B8',
    borderRadius: '2px',
    padding: '16px 20px',
  },
  row: {
    borderBottom: '1px solid #ECE6D8',
    paddingBottom: '8px',
    paddingTop: '8px',
  },
  labelCol: {
    color: '#5B6B70',
    fontSize: '13px',
    fontWeight: '600',
    paddingRight: '12px',
    verticalAlign: 'top' as const,
    width: '38%',
  },
  valueCol: {
    color: '#10303A',
    fontSize: '14px',
    lineHeight: '1.45',
    verticalAlign: 'top' as const,
    whiteSpace: 'pre-wrap' as const,
    width: '62%',
  },
  hr: {
    borderColor: '#CFC8B8',
    margin: '24px 0 16px 0',
  },
  footer: {
    color: '#5B6B70',
    fontSize: '12px',
    lineHeight: '1.5',
    margin: '0',
  },
};

export function LeadNotificationEmail({
  lang,
  preview,
  eyebrow,
  heading,
  intro,
  rows,
  footerLegal,
}: LeadNotificationEmailProps) {
  return (
    <Html lang={lang}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.brandBar}>
            <Text style={styles.brandText}>Huurbaken</Text>
          </Section>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Heading style={styles.heading}>{heading}</Heading>
          <Text style={styles.intro}>{intro}</Text>
          <Section style={styles.tableWrap}>
            {rows.map((item) => (
              <Row key={item.label} style={styles.row}>
                <Column style={styles.labelCol}>{item.label}</Column>
                <Column style={styles.valueCol}>{item.value}</Column>
              </Row>
            ))}
          </Section>
          <Hr style={styles.hr} />
          <Text style={styles.footer}>{footerLegal}</Text>
        </Container>
      </Body>
    </Html>
  );
}
