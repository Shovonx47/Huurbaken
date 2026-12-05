import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';

export type LeadConfirmationEmailProps = {
  lang: string;
  preview: string;
  eyebrow: string;
  heading: string;
  greeting: string;
  body: string;
  referenceLabel: string;
  reference: string;
  nextStepsTitle: string;
  step1: string;
  step2: string;
  step3: string;
  closing: string;
  signature: string;
  phoneLabel: string;
  phone: string;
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
    backgroundColor: '#F5F1E8',
    border: '1px solid #CFC8B8',
    borderRadius: '4px',
    margin: '0 auto',
    maxWidth: '580px',
    padding: '32px',
  },
  header: {
    backgroundColor: '#10303A',
    borderRadius: '2px',
    marginBottom: '24px',
    padding: '18px 22px',
  },
  brandText: {
    color: '#F5F1E8',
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
    margin: '0 0 18px 0',
  },
  text: {
    color: '#1C4452',
    fontSize: '15px',
    lineHeight: '1.6',
    margin: '0 0 14px 0',
  },
  refBox: {
    backgroundColor: '#ECE6D8',
    borderLeft: '3px solid #E9A23B',
    margin: '20px 0',
    padding: '14px 18px',
  },
  refLabel: {
    color: '#5B6B70',
    fontSize: '11px',
    letterSpacing: '0.1em',
    margin: '0 0 4px 0',
    textTransform: 'uppercase' as const,
  },
  refCode: {
    color: '#10303A',
    fontFamily: "'SFMono-Regular', Consolas, 'Liberation Mono', monospace",
    fontSize: '18px',
    fontWeight: '600',
    margin: '0',
  },
  stepsTitle: {
    color: '#10303A',
    fontSize: '15px',
    fontWeight: '600',
    margin: '22px 0 8px 0',
  },
  step: {
    color: '#1C4452',
    fontSize: '14px',
    lineHeight: '1.55',
    margin: '0 0 6px 0',
  },
  hr: {
    borderColor: '#CFC8B8',
    margin: '24px 0 16px 0',
  },
  signature: {
    color: '#10303A',
    fontSize: '14px',
    lineHeight: '1.55',
    margin: '18px 0 6px 0',
    whiteSpace: 'pre-line' as const,
  },
  link: {
    color: '#10303A',
    textDecoration: 'underline',
  },
  footer: {
    color: '#5B6B70',
    fontSize: '12px',
    lineHeight: '1.5',
    margin: '0',
  },
};

export function LeadConfirmationEmail({
  lang,
  preview,
  eyebrow,
  heading,
  greeting,
  body,
  referenceLabel,
  reference,
  nextStepsTitle,
  step1,
  step2,
  step3,
  closing,
  signature,
  phoneLabel,
  phone,
  footerLegal,
}: LeadConfirmationEmailProps) {
  return (
    <Html lang={lang}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.header}>
            <Text style={styles.brandText}>Huurbaken</Text>
          </Section>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Heading style={styles.heading}>{heading}</Heading>
          <Text style={styles.text}>{greeting}</Text>
          <Text style={styles.text}>{body}</Text>
          <Section style={styles.refBox}>
            <Text style={styles.refLabel}>{referenceLabel}</Text>
            <Text style={styles.refCode}>{reference}</Text>
          </Section>
          <Text style={styles.stepsTitle}>{nextStepsTitle}</Text>
          <Text style={styles.step}>{step1}</Text>
          <Text style={styles.step}>{step2}</Text>
          <Text style={styles.step}>{step3}</Text>
          <Text style={styles.text}>{closing}</Text>
          <Text style={styles.signature}>{signature}</Text>
          <Text style={styles.step}>
            {phoneLabel}{' '}
            <Link href={`tel:${phone.replace(/\s+/g, '')}`} style={styles.link}>
              {phone}
            </Link>
          </Text>
          <Hr style={styles.hr} />
          <Text style={styles.footer}>{footerLegal}</Text>
        </Container>
      </Body>
    </Html>
  );
}
