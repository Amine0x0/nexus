export default function AuthFooter() {
  return (
    <p className="text-center font-label-sm text-label-sm text-text-muted pt-space-xs">
      By continuing you accept the{' '}
      <a href="/terms" className="text-primary hover:text-primary-fixed transition-colors">
        Terms of Service
      </a>
      {' '}and{' '}
      <a href="/privacy" className="text-primary hover:text-primary-fixed transition-colors">
        Privacy Policy
      </a>
    </p>
  );
}