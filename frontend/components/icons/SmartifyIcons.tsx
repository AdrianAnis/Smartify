import type { ComponentType, ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement>;
export type IconComponent = ComponentType<IconProps>;

function Glyph({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="square"
      strokeLinejoin="miter"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconQuizzes(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M4.5 2.5h8l3 3v12h-11z" />
      <rect x="7" y="8" width="2" height="2" fill="currentColor" stroke="none" />
      <rect x="7" y="12" width="2" height="2" fill="currentColor" stroke="none" />
      <path d="M11 9h2M11 13h2" />
    </Glyph>
  );
}

export function IconCreateQuiz(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M9.5 17.5h-5v-15h8l3 3v4" />
      <path d="M14.5 12v6M11.5 15h6" />
      <rect x="7" y="7" width="2" height="2" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconBilling(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="2.5" y="4.5" width="15" height="11" />
      <rect x="2.5" y="7" width="15" height="2.5" fill="currentColor" stroke="none" />
      <path d="M5.5 12.5h3" />
    </Glyph>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
    </Glyph>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="3.5" y="3.5" width="9.5" height="9.5" />
      <path d="M13.5 13.5l3 3" />
    </Glyph>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </Glyph>
  );
}

export function IconExcluded(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M5.5 10h9" />
    </Glyph>
  );
}

export function IconHome(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M3 9.5L10 3.5l7 6V17H3z" />
      <rect x="8.25" y="11.5" width="3.5" height="5.5" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconBlueprint(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="2.5" y="3.5" width="15" height="13" />
      <rect x="2.5" y="3.5" width="15" height="3" fill="currentColor" stroke="none" />
      <path d="M8 6.5v10M2.5 11.5h15" />
    </Glyph>
  );
}

export function IconRemedial(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M15.5 8.5A6 6 0 1 0 16 12" />
      <path d="M16 3.5v5h-5" />
      <rect x="8.75" y="8.75" width="2.5" height="2.5" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconPaperCheck(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M9 17.5H4.5v-15h8l3 3V9" />
      <path d="M11 14.5l2 2 4-4.5" />
      <rect x="7" y="6.5" width="2" height="2" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconSettings(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13" />
      <rect x="11" y="4" width="3" height="3" fill="currentColor" stroke="none" />
      <rect x="5.5" y="8.5" width="3" height="3" fill="currentColor" stroke="none" />
      <rect x="9.5" y="13" width="3" height="3" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconMore(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="3" y="8.75" width="2.5" height="2.5" fill="currentColor" stroke="none" />
      <rect x="8.75" y="8.75" width="2.5" height="2.5" fill="currentColor" stroke="none" />
      <rect x="14.5" y="8.75" width="2.5" height="2.5" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconUpload(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M10 13V3.5M6 7.5l4-4 4 4" />
      <path d="M3.5 12.5v4h13v-4" />
    </Glyph>
  );
}

export function IconDevice(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="2.5" y="4" width="11" height="8" />
      <path d="M1.5 15h13" />
      <rect x="14.5" y="7" width="4" height="9" />
      <rect x="15.75" y="13.5" width="1.5" height="1.5" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconPaper(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M4.5 2.5h8l3 3v12h-11z" />
      <path d="M7 8.5h6M7 11.5h6M7 14.5h3.5" />
    </Glyph>
  );
}

export function IconResult(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M2.5 17.5h15" />
      <rect x="4" y="10" width="2.5" height="5" fill="currentColor" stroke="none" />
      <rect x="8.75" y="6" width="2.5" height="9" fill="currentColor" stroke="none" />
      <rect x="13.5" y="3" width="2.5" height="12" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconSidebarExpanded(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="2.5" y="3.5" width="15" height="13" />
      <rect x="2.5" y="3.5" width="5" height="13" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function IconSidebarCollapsed(props: IconProps) {
  return (
    <Glyph {...props}>
      <rect x="2.5" y="3.5" width="15" height="13" />
      <path d="M7.5 3.5v13" />
    </Glyph>
  );
}

export function IconAssistant(props: IconProps) {
  return (
    <Glyph {...props}>
      <path d="M2.5 3.5h15v10h-8l-4 3.5v-3.5h-3z" />
      <path d="M6 7.5h8M6 10.5h5" />
    </Glyph>
  );
}
