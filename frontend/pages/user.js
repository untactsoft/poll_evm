// user.js - 사용자 페이지. 투표 참여, 결과 확인, 포인트/토큰 관리 등 일반 사용자 기능 제공.
import { useEffect, useState } from "react";
import { ethers } from "ethers";
import TransactionLink from "../components/TransactionLink";
import Link from "next/link";

export default function User() {
  const [walletAddress, setWalletAddress] = useState("");
  const [polls, setPolls] = useState([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [selectedPoll, setSelectedPoll] = useState(null);
  const [isVoting, setIsVoting] = useState(false);
  const [lastTxHash, setLastTxHash] = useState("");
  const [points, setPoints] = useState(null);
  const [amount, setAmount] = useState("");
  const [isExchanging, setIsExchanging] = useState(false);
  const [isCharging, setIsCharging] = useState(false);
  const [isLoadingPolls, setIsLoadingPolls] = useState(false);
  const [tokenBalance, setTokenBalance] = useState(null);
  const [tokenDecimals, setTokenDecimals] = useState(18); // 토큰 decimals 상태 추가
  const [voteAmount, setVoteAmount] = useState("1");

  const VOTING_SYSTEM_ABI = [
    "function vote(bytes32 pollId, uint256 candidateIndex, uint256 amount)",
  ];
  const ERC20_ABI = [
    "function approve(address spender, uint256 amount) returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function decimals() view returns (uint8)",
  ];

  const connectWallet = async () => {
    if (window.ethereum) {
      if (isConnecting) return; // 중복 실행 방지
      
      setIsConnecting(true);
      try {
        // Polygon 메인넷으로 네트워크 변경 요청
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: process.env.NEXT_PUBLIC_POLYGON_CHAIN_ID || '0x89' }], // Polygon 메인넷 chainId
        });
        
        const accounts = await window.ethereum.request({
          method: 'eth_requestAccounts',
        });
        const address = accounts[0];
        setWalletAddress(address);
        fetchPoints(address);
        fetchTokenBalance(address);
      } catch (err) {
        console.error(err);
        alert("지갑 연결 실패");
      } finally {
        setIsConnecting(false);
      }
    } else {
      alert("MetaMask 지갑을 설치하세요!");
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

  // fetchPolls를 2초 지연해서 호출하는 헬퍼 함수
  function fetchPollsDelayed() {
    setTimeout(() => {
      fetchPolls();
    }, 2000);
  }

  useEffect(() => {
    fetchPolls();
  }, []);

  const getPollStatus = (deadline) => {
    const now = Math.floor(Date.now() / 1000);
    const isActive = now < deadline;
    const timeLeft = deadline - now;
    
    if (!isActive) {
      return { status: "마감됨", color: "#f44336" };
    }
    
    const days = Math.floor(timeLeft / 86400);
    const hours = Math.floor((timeLeft % 86400) / 3600);
    
    if (days > 0) {
      return { status: `${days}일 ${hours}시간 남음`, color: "#4CAF50" };
    } else if (hours > 0) {
      return { status: `${hours}시간 남음`, color: "#FF9800" };
    } else {
      const minutes = Math.floor((timeLeft % 3600) / 60);
      return { status: `${minutes}분 남음`, color: "#f44336" };
    }
  };

  const fetchTokenBalance = async (address) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const tokenAddress = process.env.NEXT_PUBLIC_VOTING_TOKEN_ADDRESS || '0xAbc011A7466B3F8980408BC942186a690aB73d67';
      
      const ERC20_ABI = [
        "function balanceOf(address owner) view returns (uint256)",
        "function decimals() view returns (uint8)",
        "function symbol() view returns (string)"
      ];
      
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
      const balance = await tokenContract.balanceOf(address);
      const decimals = await tokenContract.decimals();
      const symbol = await tokenContract.symbol();
      setTokenDecimals(Number(decimals));
      setTokenBalance({
        balance: ethers.formatUnits(balance, decimals),
        symbol: symbol
      });
    } catch (err) {
      console.error("토큰 잔액 조회 실패:", err);
      setTokenBalance({ balance: "0", symbol: "VOTE" });
      setTokenDecimals(18);
    }
  };

  const fetchPoints = async (address) => {
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBaseUrl}/api/point/${address}`);
      if (!res.ok) {
        alert("포인트 조회 실패");
        return;
      }
      const data = await res.json();
      setPoints(data.points);
    } catch (err) {
      console.error("포인트 조회 실패:", err);
      alert("포인트 조회 중 오류가 발생했습니다.");
    }
  };

  const checkPoints = () => {
    if (!walletAddress) {
      alert("지갑을 먼저 연결하세요!");
      return;
    }
    fetchPoints(walletAddress);
  };

  const chargePoints = async () => {
    if (!walletAddress) {
      alert("지갑을 먼저 연결하세요!");
      return;
    }
    if (isCharging) return; // 중복 실행 방지

    setIsCharging(true);
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
      const defaultChargeAmount = process.env.NEXT_PUBLIC_DEFAULT_POINT_CHARGE_AMOUNT || 100;
      const res = await fetch(`${apiBaseUrl}/api/point/charge/${walletAddress}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: defaultChargeAmount }),
      });
      
      const data = await res.json();
      if (res.ok) {
        alert(`${data.message}\n이전 포인트: ${data.previousPoints}\n현재 포인트: ${data.newPoints}`);
        setPoints(data.newPoints);
      } else {
        alert(`포인트 충전 실패: ${data.message}`);
      }
    } catch (err) {
      console.error("포인트 충전 실패:", err);
      alert("포인트 충전 중 오류가 발생했습니다.");
    } finally {
      setIsCharging(false);
    }
  };

  const exchangePoints = async () => {
    if (!walletAddress) return alert("지갑을 먼저 연결하세요");
    if (!amount || isNaN(amount) || Number(amount) <= 0) return alert("유효한 수량을 입력하세요!");
    if (isExchanging) return; // 중복 실행 방지

    setIsExchanging(true);
    try {
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBaseUrl}/api/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress, amount }),
      });
      const data = await res.json();
      
      alert(data.message);
      setLastTxHash(data.txHash || "");
      setPoints(data.remainingPoints);
      setAmount("");
    } catch (err) {
      console.error(err);
      alert("교환 실패");
    } finally {
      setIsExchanging(false);
    }
  };

  // 투표 모달 내에서 투표 수량 입력란 제거, 버튼 클릭 시 1표만 투표
  // handleVote 함수는 항상 amount=1로 호출
  const handleVote = async (pollId, candidateIndex) => {
    if (!walletAddress) {
      alert("투표하려면 지갑을 먼저 연결하세요!");
      return;
    }
    if (isVoting) return;
    if (tokenBalance && parseFloat(tokenBalance.balance) < 1 / (10 ** tokenDecimals)) {
      alert(`토큰 잔액이 부족합니다. 보유: ${tokenBalance.balance} ${tokenBalance.symbol}`);
      return;
    }
    setIsVoting(true);
    try {
      // 1. MetaMask signer 준비
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      // 2. poll 정보 찾기
      const poll = polls.find(p => p.id === pollId);
      if (!poll) throw new Error("투표 정보를 찾을 수 없습니다.");
      // 3. 투표 토큰 approve (필요시)
      const tokenContract = new ethers.Contract(poll.requiredToken, ERC20_ABI, signer);
      const decimals = await tokenContract.decimals();
      const amount = ethers.parseUnits("1", decimals); // 1표 = 1 * 10^decimals
      const allowance = await tokenContract.allowance(walletAddress, process.env.NEXT_PUBLIC_VOTING_SYSTEM_ADDRESS);
      if (allowance < amount) {
        const approveTx = await tokenContract.approve(process.env.NEXT_PUBLIC_VOTING_SYSTEM_ADDRESS, amount);
        await approveTx.wait();
      }
      // 4. vote 트랜잭션 전송
      const votingSystem = new ethers.Contract(process.env.NEXT_PUBLIC_VOTING_SYSTEM_ADDRESS, VOTING_SYSTEM_ABI, signer);
      const voteTx = await votingSystem.vote(pollId, candidateIndex, amount);
      await voteTx.wait();
      alert(`✅ 투표 완료! (1 ${tokenBalance?.symbol || '토큰'})`);
      setLastTxHash(voteTx.hash || "");
      fetchPollsDelayed(); // 투표 완료 후 투표 목록 새로고침
      fetchTokenBalance(walletAddress);
      setSelectedPoll(null);
    } catch (err) {
      console.error(err);
      alert("투표 실패: " + (err?.reason || err?.message || err));
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '2rem',
        borderBottom: '2px solid #2196F3',
        paddingBottom: '1rem'
      }}>
        <h1 style={{ color: '#2196F3', margin: 0 }}>👤 사용자 페이지</h1>
        <Link href="/" style={{ 
          textDecoration: 'none',
          padding: '10px 20px',
          backgroundColor: '#2196F3',
          color: 'white',
          borderRadius: '5px',
          fontSize: '14px'
        }}>
          ← 메인으로
        </Link>
      </div>

      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '2rem'
      }}>
        <div>
          {!walletAddress ? (
            <button 
              onClick={connectWallet}
              disabled={isConnecting}
              style={{ 
                opacity: isConnecting ? 0.6 : 1,
                cursor: isConnecting ? 'not-allowed' : 'pointer',
                padding: '12px 24px',
                fontSize: '16px',
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '5px'
              }}
            >
              {isConnecting ? '연결 중...' : 'MetaMask 지갑 연결'}
            </button>
          ) : (
            <div style={{ 
              backgroundColor: '#e3f2fd', 
              padding: '1rem', 
              borderRadius: '5px',
              marginBottom: '0.5rem'
            }}>
              <p style={{ margin: 0, color: '#1976d2' }}>
                💳 연결된 지갑: {walletAddress}
              </p>
              {tokenBalance && (
                <p style={{ margin: 0, color: '#1976d2', fontWeight: 500 }}>
                  🪙 보유 투표 토큰: {tokenBalance.balance} {tokenBalance.symbol}
                </p>
              )}
            </div>
          )}
        </div>
        <div style={{ fontSize: '0.9rem', color: '#666' }}>
          {!walletAddress ? 
            "투표하려면 지갑을 연결하세요" : 
            "지갑이 연결되어 투표할 수 있습니다"
          }
        </div>
      </div>

      {walletAddress && (
        <>
          <h2>💰 포인트 관리</h2>
          <div style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '1rem', 
            borderRadius: '5px',
            marginBottom: '2rem'
          }}>
            <button onClick={checkPoints}>포인트 조회</button>
            <button 
              onClick={chargePoints}
              disabled={isCharging}
              style={{ 
                marginLeft: '10px',
                opacity: isCharging ? 0.6 : 1,
                cursor: isCharging ? 'not-allowed' : 'pointer'
              }}
            >
              {isCharging ? '충전 중...' : '포인트 충전 (+100)'}
            </button>
            <br />
            <input
              placeholder="교환할 수량 (예: 1)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ marginTop: '10px', marginRight: '10px' }}
            />
            <button 
              onClick={exchangePoints} 
              disabled={isExchanging}
              style={{ 
                opacity: isExchanging ? 0.6 : 1,
                cursor: isExchanging ? 'not-allowed' : 'pointer'
              }}
            >
              {isExchanging ? '처리 중...' : '포인트 → Token 교환'}
            </button>
            {points !== null && <p style={{ marginTop: '10px', margin: 0 }}>현재 포인트: {points}</p>}
          </div>
        </>
      )}

      <h2>🗳️ 투표 가능한 투표</h2>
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
            borderTop: '4px solid #2196F3',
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
          <p style={{ color: '#666', margin: 0 }}>진행 중인 투표가 없습니다.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem' }}>
          {polls.map((poll) => {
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
                boxShadow: '0 2px 8px rgba(33,150,243,0.08)',
                padding: 24,
                marginBottom: 16
              }}>
                <h3 style={{ color: '#1976d2', marginBottom: 8 }}>{poll.title}</h3>
                <div style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>
                  <b>마감일:</b> {new Date(poll.deadline * 1000).toLocaleString()}<br/>
                  <b>상태:</b> {isActive ? <span style={{ color: '#2196F3' }}>진행중</span> : <span style={{ color: '#f44336' }}>마감</span>}
                </div>
                <div style={{ fontSize: 14, marginBottom: 8 }}>
                  <b>후보자 및 득표수:</b>
                  <ul style={{ margin: '8px 0 0 0', padding: 0, listStyle: 'none' }}>
                    {poll.candidates.map((c, idx) => (
                      <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                        <span>{c}</span>
                        <span style={{ color: '#1976d2', fontWeight: 500 }}>{ethers.formatUnits(poll.votes[idx] || 0, tokenDecimals)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => setSelectedPoll(poll)}
                  style={{
                    marginTop: 8,
                    backgroundColor: '#2196F3',
                    color: 'white',
                    border: 'none',
                    borderRadius: 5,
                    padding: '8px 16px',
                    cursor: 'pointer',
                    fontWeight: 500
                  }}
                  disabled={!isActive}
                >
                  {isActive ? '투표하기' : '마감됨'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ 
        marginTop: '3rem', 
        padding: '1.5rem',
        backgroundColor: '#f5f5f5',
        borderRadius: '10px',
        textAlign: 'center'
      }}>
        <h3 style={{ color: '#333', marginBottom: '1rem' }}>📋 투표 안내</h3>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1rem',
          textAlign: 'left'
        }}>
          <div>
            <h4 style={{ color: '#2196F3', marginBottom: '0.5rem' }}>1. 포인트 충전 및 토큰 교환</h4>
            <p style={{ color: '#666', fontSize: '0.9rem', margin: 0 }}>
              포인트를 충전하고, 포인트를 투표 토큰으로 교환할 수 있습니다.<br/>
              (지갑 연결 후 포인트 관리 섹션에서 진행)
            </p>
          </div>
          <div>
            <h4 style={{ color: '#2196F3', marginBottom: '0.5rem' }}>2. 지갑 연결</h4>
            <p style={{ color: '#666', fontSize: '0.9rem', margin: 0 }}>
              MetaMask 지갑을 연결해야 투표 및 토큰 교환이 가능합니다.
            </p>
          </div>
          <div>
            <h4 style={{ color: '#2196F3', marginBottom: '0.5rem' }}>3. 투표 선택</h4>
            <p style={{ color: '#666', fontSize: '0.9rem', margin: 0 }}>
              참여하고 싶은 투표를 선택하여 상세 정보를 확인하세요.
            </p>
          </div>
          <div>
            <h4 style={{ color: '#2196F3', marginBottom: '0.5rem' }}>4. 투표 실행</h4>
            <p style={{ color: '#666', fontSize: '0.9rem', margin: 0 }}>
              후보자를 선택하면 1개의 투표 토큰이 소모되어 블록체인에 투표가 기록됩니다.
            </p>
          </div>
        </div>
      </div>

      {/* 투표 모달 */}
      {selectedPoll && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '10px',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '80vh',
            overflow: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{ margin: 0, color: '#2196F3' }}>🗳️ 투표하기</h2>
              <button 
                onClick={() => setSelectedPoll(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#666'
                }}
              >
                ×
              </button>
            </div>

            <h3 style={{ marginBottom: '1rem' }}>{selectedPoll.title}</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <strong>후보자:</strong>
              <div style={{ marginTop: '0.5rem' }}>
                {selectedPoll.candidates.map((candidate, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem',
                    border: '1px solid #ddd',
                    borderRadius: '5px',
                    marginBottom: '0.5rem'
                  }}>
                    <span>{candidate}</span>
                    <span style={{ color: '#666' }}>
                      {ethers.formatUnits(selectedPoll.votes[index] || 0, tokenDecimals)} 표
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <strong>마감일:</strong> {new Date(selectedPoll.deadline * 1000).toLocaleString()}
            </div>

            {walletAddress && tokenBalance && (
              <div style={{ 
                marginBottom: '1rem',
                padding: '0.5rem',
                backgroundColor: '#e3f2fd',
                borderRadius: '5px',
                border: '1px solid #2196F3'
              }}>
                <strong>보유 토큰:</strong> {tokenBalance.balance} {tokenBalance.symbol}
              </div>
            )}

            {getPollStatus(selectedPoll.deadline).status === "마감됨" ? (
              <div style={{ textAlign: 'center', color: '#f44336' }}>
                <p>이 투표는 마감되었습니다.</p>
              </div>
            ) : !walletAddress ? (
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#666', marginBottom: '1rem' }}>
                  투표하려면 지갑을 연결하세요
                </p>
                <button 
                  onClick={connectWallet}
                  disabled={isConnecting}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#2196F3',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: isConnecting ? 'not-allowed' : 'pointer',
                    opacity: isConnecting ? 0.6 : 1
                  }}
                >
                  {isConnecting ? '연결 중...' : '지갑 연결'}
                </button>
              </div>
                         ) : (
               <div style={{ marginBottom: '1rem' }}>
                 <p style={{ marginBottom: '1rem', color: '#666' }}>
                   투표할 후보자를 선택하세요 (각 버튼 클릭 시 1표씩 투표):
                 </p>
                 
                 {selectedPoll.candidates.map((candidate, index) => (
                   <button
                     key={index}
                     onClick={() => handleVote(selectedPoll.id, index)}
                     disabled={isVoting}
                     style={{
                       display: 'block',
                       width: '100%',
                       padding: '1rem',
                       marginBottom: '0.5rem',
                       backgroundColor: '#2196F3',
                       color: 'white',
                       border: 'none',
                       borderRadius: '5px',
                       cursor: isVoting ? 'not-allowed' : 'pointer',
                       opacity: isVoting ? 0.6 : 1
                     }}
                   >
                     {isVoting ? '투표 처리 중...' : `${candidate}에게 1표 투표`}
                   </button>
                 ))}
               </div>
             )}
          </div>
        </div>
      )}

      {lastTxHash && (
        <div style={{ marginTop: '2rem' }}>
          <TransactionLink txHash={lastTxHash} />
        </div>
      )}
    </div>
  );
} 