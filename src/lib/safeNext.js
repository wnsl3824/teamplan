// 로그인 후 돌아갈 주소: 같은 사이트 경로만 허용 (외부 주소로 튕기는 오픈 리다이렉트 방지)
export const safeNext = n => (n?.startsWith('/') && !n.startsWith('//') && !n.includes('\\') ? n : '/')
