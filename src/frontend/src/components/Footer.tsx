export default function Footer() {
  const year = new Date().getFullYear();
  const utm = `https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`;
  return (
    <footer className="border-t border-border bg-secondary/50 py-6 mt-auto">
      <div className="max-w-5xl mx-auto px-4 text-center text-sm text-muted-foreground">
        © {year} PotholeReporter. Built with ❤️ using{" "}
        <a
          href={utm}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline font-medium"
        >
          caffeine.ai
        </a>
      </div>
    </footer>
  );
}
