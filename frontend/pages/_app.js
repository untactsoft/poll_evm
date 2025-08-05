// _app.js - Next.js 커스텀 App 컴포넌트. 글로벌 스타일 및 페이지 초기화 담당.

export default function MyApp({ Component, pageProps }) {
  return <Component {...pageProps} />;
}
