// admin.js - 관리자 페이지. 투표 생성, 목록 조회 시스템 관리 기능 제공. 관리자만 접근 가능.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ethers } from "ethers";
import TransactionLink from "../components/TransactionLink";

const ERC20_ABI = [
  "function symbol() view returns (string)",
  "function name() view returns (string)",
  "function decimals() view returns (uint8)"
];

const VOTING_SYSTEM_ABI = [
  "function endPoll(bytes32 pollId)",
  "function withdrawTokens(address token, address to, uint256 amount)"
];

export default function Admin() {
  const [serverAddress, setServerAddress] = useState("");
  const [polls, setPolls] = useState([]);
  const [isLoadingPolls, setIsLoadingPolls] = useState(false);
  const [tokenInfoMap, setTokenInfoMap] = useState({}); // 토큰 주소별 정보 캐시

  // --- 투표 생성 관련 상태 ---
  const [title, setTitle] = useState("");
  const [candidates, setCandidates] = useState("");
  const [deadline, setDeadline] = useState("");
  const [mint, setMint] = useState(process.env.NEXT_PUBLIC_VOTING_TOKEN_ADDRESS || "0xAbc011A7466B3F8980408BC942186a690aB73d67");
  const [lastTxHash, setLastTxHash] = useState("");
  const [isCreatingPoll, setIsCreatingPoll] = useState(false);

  const fetchServerAddress = async () => {
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBaseUrl}/api/server-address`);
      if (res.ok) {
        const data = await res.json();
        setServerAddress(data.address);
      }
    } catch (err) {
      console.error("서버 주소 조회 실패:", err);
    }
  };





  const fetchPolls = async () => {
    setIsLoadingPolls(true);
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBaseUrl}/api/polls`);
      const data = await res.json();
      setPolls(data.polls);
    } catch (err) {
      console.error("투표 목록 불러오기 실패:", err);
    } finally {
      setIsLoadingPolls(false);
    }
  };

  // 토큰 정보 동적 조회
  const fetchTokenInfo = async (tokenAddress) => {
    if (!tokenAddress || tokenInfoMap[tokenAddress]) return;
    try {
      const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_POLYGON_RPC_URL || "https://polygon-rpc.com");
      const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
      const [symbol, name, decimals] = await Promise.all([
        contract.symbol(),
        contract.name(),
        contract.decimals()
      ]);
      setTokenInfoMap((prev) => ({ ...prev, [tokenAddress]: { symbol, name, decimals } }));
    } catch (err) {
      setTokenInfoMap((prev) => ({ ...prev, [tokenAddress]: { symbol: "?", name: "?", decimals: 18 } }));
    }
  };

  useEffect(() => {
    fetchPolls();
    fetchServerAddress();
  }, []);

  // polls가 바뀔 때마다 필요한 토큰 정보 조회
  useEffect(() => {
    polls.forEach((poll) => {
      if (poll.requiredToken) fetchTokenInfo(poll.requiredToken);
    });
  }, [polls]);


  const createPoll = async () => {
    if (!title || !candidates || !deadline || !mint) {
      alert("모든 필드를 입력하세요!");
      return;
    }
    if (isCreatingPoll) return; // 중복 실행 방지

    setIsCreatingPoll(true);
    try {
      const candidateArray = candidates.split(",").map((c) => c.trim());
      // 날짜 입력을 Unix timestamp로 변환 (자정 기준)
      const selectedDate = new Date(deadline + 'T23:59:59');
      const unixDeadline = Math.floor(selectedDate.getTime() / 1000);

      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBaseUrl}/api/poll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          candidates: candidateArray,
          deadline: unixDeadline,
          requiredMint: mint,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`✅ 투표 생성 완료!\nPoll ID: ${data.pollId}`);
        setLastTxHash(data.txHash || "");
        fetchPolls(); // 새 투표 목록 갱신
        setTitle("");
        setCandidates("");
        setDeadline("");
        setMint("");
      } else {
        alert(`❌ 생성 실패: ${data.message}`);
      }
    } catch (err) {
      console.error(err);
      alert("투표 생성 실패");
    } finally {
      setIsCreatingPoll(false);
    }
  };

  

  return (
    <div style={{ padding: 20 }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '2rem',
        borderBottom: '2px solid #4CAF50',
        paddingBottom: '1rem'
      }}>
        <h1 style={{ color: '#4CAF50', margin: 0 }}>👨‍💼 관리자 페이지</h1>
        <Link href="/" style={{ 
          textDecoration: 'none',
          padding: '10px 20px',
          backgroundColor: '#4CAF50',
          color: 'white',
          borderRadius: '5px',
          fontSize: '14px'
        }}>
          ← 메인으로
        </Link>
      </div>

      <div style={{ 
        backgroundColor: '#e8f5e8', 
        padding: '1rem', 
        borderRadius: '5px',
        marginBottom: '2rem'
      }}>
        <p style={{ margin: 0, color: '#2e7d32' }}>
          🏢 관리자 지갑 주소: {serverAddress || '로딩 중...'}
        </p>
      </div>

      {/* 투표 생성 섹션을 투표 관리 섹션 위로 이동 */}
      <h2>🗳️ 투표 생성</h2>
      <div style={{
        maxWidth: 480,
        textAlign: 'left', // Add left alignment
        background: '#f8f9fa',
        borderRadius: 12,
        boxShadow: '0 2px 8px rgba(33,150,243,0.07)',
        padding: 32,
        marginBottom: 32,
        border: '1px solid #e0e0e0'
      }}>
        <div style={{ marginBottom: 18 }}>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>투표 제목</label>
          <input
            placeholder="예: 2025년도 학생회장 선거?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid #ccc', fontSize: 16 }}
          />
        </div>
        <div style={{ marginBottom: 18 }}>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>후보자 목록</label>
          <input
            placeholder="쉼표(,)로 구분: 홍길동, 김철수, 이영희"
            value={candidates}
            onChange={(e) => setCandidates(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid #ccc', fontSize: 16 }}
          />
          <div style={{ color: '#888', fontSize: 13, marginTop: 4 }}>
            예시: 홍길동, 김철수, 이영희
          </div>
        </div>
        <div style={{ marginBottom: 18 }}>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>마감일</label>
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            style={{ padding: 10, borderRadius: 6, border: '1px solid #ccc', fontSize: 16 }}
          />
          <div style={{ color: '#888', fontSize: 13, marginTop: 4 }}>
            투표 마감일을 선택하세요 (자정 기준)
          </div>
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>투표용 토큰 컨트랙트 주소</label>
          <input
            placeholder="예: 0x..."
            value={mint}
            onChange={(e) => setMint(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid #ccc', fontSize: 16 }}
          />
          <div style={{ color: '#888', fontSize: 13, marginTop: 4 }}>
            기본값: {process.env.NEXT_PUBLIC_VOTING_TOKEN_ADDRESS || '0xAbc011A7466B3F8980408BC942186a690aB73d67'}
          </div>
        </div>
        <button 
          onClick={createPoll} 
          disabled={isCreatingPoll}
          style={{ 
            width: '100%',
            opacity: isCreatingPoll ? 0.6 : 1,
            cursor: isCreatingPoll ? 'not-allowed' : 'pointer',
            background: 'linear-gradient(90deg, #4CAF50 60%, #2196F3 100%)',
            color: 'white',
            border: 'none',
            padding: '14px 0',
            borderRadius: '6px',
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: 1
          }}
        >
          {isCreatingPoll ? '투표 생성 중...' : '투표 생성하기'}
        </button>
      </div>
      {lastTxHash && <TransactionLink txHash={lastTxHash} />}

      <h2>🗳️ 투표 관리</h2>
      {isLoadingPolls ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '2rem',
          backgroundColor: '#f8f9fa',
          borderRadius: '10px'
        }}>
          <div style={{
            display: 'inline-block',
            width: '40px',
            height: '40px',
            border: '4px solid #e3e3e3',
            borderTop: '4px solid #4CAF50',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '1rem'
          }}></div>
          <p style={{ color: '#666', margin: 0 }}>투표 목록을 불러오는 중...</p>
        </div>
      ) : polls.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '2rem',
          backgroundColor: '#f8f9fa',
          borderRadius: '10px'
        }}>
          <p style={{ color: '#666', margin: 0 }}>생성된 투표가 없습니다.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem' }}>
          {polls.map((poll) => {
            const tokenInfo = tokenInfoMap[poll.requiredToken] || {};
            const now = Math.floor(Date.now() / 1000);
            const isActive = poll.isActive && now < parseInt(poll.deadline);
            return (
              <div key={poll.id} style={{
                flex: '1 1 350px',
                minWidth: 320,
                maxWidth: 400,
                background: '#fff',
                border: '1px solid #e0e0e0',
                borderRadius: 10,
                boxShadow: '0 2px 8px rgba(76,175,80,0.08)',
                padding: 24,
                marginBottom: 16
              }}>
                <h3 style={{ color: '#388e3c', marginBottom: 8 }}>{poll.title}</h3>
                <div style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>
                  <b>마감일:</b> {new Date(poll.deadline * 1000).toLocaleString()}<br/>
                  <b>상태:</b> {isActive ? <span style={{ color: '#4CAF50' }}>진행중</span> : <span style={{ color: '#f44336' }}>마감</span>}
                </div>
                <div style={{ fontSize: 14, marginBottom: 8 }}>
                  <b>후보자 및 득표수:</b>
                  <ul style={{ margin: '8px 0 0 0', padding: 0, listStyle: 'none' }}>
                    {poll.candidates.map((c, idx) => (
                      <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                        <span>{c}</span>
                        <span style={{ color: '#388e3c', fontWeight: 500 }}>
                          {typeof ethers !== 'undefined' && ethers.formatUnits
                            ? ethers.formatUnits(poll.votes[idx] || 0, tokenInfo.decimals ?? 18)
                            : poll.votes[idx]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div style={{ fontSize: 13, color: '#888', marginBottom: 8 }}>
                  <b>투표 필요 토큰:</b> {poll.requiredToken}<br/>
                  <b>토큰 정보:</b> {tokenInfo.symbol || '?'} ({tokenInfo.name || '?'})<br/>
                  <b>생성자:</b> {poll.creator}<br/>
                  <b>투표 Owner:</b> {poll.creator}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
} 