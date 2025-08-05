import Link from "next/link";
// index.js - dApp 메인 페이지. 관리자/사용자 페이지로 이동하는 네비게이션 및 간단한 설명 제공.

export default function Home() {
  return (
    <div style={{ 
      padding: 40, 
      textAlign: 'center',
      fontFamily: 'Arial, sans-serif',
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      <h1 style={{ 
        fontSize: '2.5rem', 
        color: '#333',
        marginBottom: '2rem'
      }}>
        🌟 투표 시스템 (Polygon Mainnet)
      </h1>
      
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        gap: '2rem',
        flexWrap: 'wrap'
      }}>
        <Link href="/admin" style={{ textDecoration: 'none' }}>
          <div style={{
            width: '300px',
            height: '200px',
            border: '2px solid #4CAF50',
            borderRadius: '15px',
            padding: '2rem',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            backgroundColor: '#f8fff8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = '0 10px 25px rgba(76, 175, 80, 0.3)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = 'none';
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👨‍💼</div>
            <h2 style={{ color: '#4CAF50', margin: '0 0 1rem 0' }}>관리자 페이지</h2>
            <p style={{ color: '#666', margin: 0, lineHeight: '1.5' }}>
              투표 생성 및 관리<br/>
              포인트 관리<br/>
              시스템 관리
            </p>
          </div>
        </Link>

        <Link href="/user" style={{ textDecoration: 'none' }}>
          <div style={{
            width: '300px',
            height: '200px',
            border: '2px solid #2196F3',
            borderRadius: '15px',
            padding: '2rem',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            backgroundColor: '#f8fbff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'translateY(-5px)';
            e.target.style.boxShadow = '0 10px 25px rgba(33, 150, 243, 0.3)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = 'none';
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👤</div>
            <h2 style={{ color: '#2196F3', margin: '0 0 1rem 0' }}>사용자 페이지</h2>
            <p style={{ color: '#666', margin: 0, lineHeight: '1.5' }}>
              투표 참여<br/>
              포인트 조회<br/>
              토큰충전<br/>
              투표 결과 확인
            </p>
          </div>
        </Link>
      </div>

      <div style={{ 
        marginTop: '3rem', 
        padding: '1rem',
        backgroundColor: '#f5f5f5',
        borderRadius: '10px',
        fontSize: '0.9rem',
        color: '#666'
      }}>
        <p style={{ margin: '0 0 0.5rem 0' }}>
          <strong>관리자 페이지:</strong> 투표 생성, 포인트 관리, 시스템 관리
        </p>
        <p style={{ margin: 0 }}>
          <strong>사용자 페이지:</strong> 투표 참여, 투표 조회, 결과 확인
        </p>
      </div>
    </div>
  );
}