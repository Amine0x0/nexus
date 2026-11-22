import LegalFooter from '../../../components/legal/LegalFooter';

// Kept as the auth-card entry point; the links themselves live in LegalFooter
// so the login flow and the signed-in layout cannot drift apart.
export default function AuthFooter() {
  return <LegalFooter variant="inline" />;
}
