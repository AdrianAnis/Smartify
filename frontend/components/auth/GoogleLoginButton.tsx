import Image from "next/image";

interface GoogleLoginButtonProps {
  href: string;
  text?: string;
}

export function GoogleLoginButton({ href, text = "Lanjutkan dengan Google" }: GoogleLoginButtonProps) {
  return (
    <a
      href={href}
      className="focus-ring flex min-h-12 w-full items-center justify-center gap-3 rounded-md border border-field-line bg-card px-4 text-[15px] font-semibold text-foreground transition-colors hover:border-field-line-hover hover:bg-soft"
    >
      <Image src="/google.svg" alt="" width={20} height={20} />
      {text}
    </a>
  );
}
