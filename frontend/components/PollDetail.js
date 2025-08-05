import { useEffect, useState } from "react";
import { ethers } from "ethers";
import TransactionLink from "./TransactionLink";

export default function PollDetail({ id }) {
  const [poll, setPoll] = useState(null);
  const [walletAddress, setWalletAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastTxHash, setLastTxHash] = useState("");
  const [votingStates, setVotingStates] = useState({});
  const [isConnecting, setIsConnecting] = useState(false);

  const fetchPoll = async () => {
    const res = await fetch("http://localhost:4000/api/polls");
    const data = await res.json();
    const found = data.polls.find(p => p.id === id);
    if (found) {
      setPoll(found);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (id) fetchPoll();
  }, [id]);

  const connectWallet = async () => {
    if (window.ethereum) {
      if (isConnecting) return; // 중복 실행 방지
      
      setIsConnecting(true);
      try {
        // Polygon 메인넷으로 네트워크 변경 요청
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x89' }], // Polygon 메인넷 chainId
        });
        
        const accounts = await window.ethereum.request({
          method: 'eth_requestAccounts',
        });
        const address = accounts[0];
        setWalletAddress(address);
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

  const handleVote = async (candidateIndex) => {
    if (!amount) return alert("수량을 입력하세요!");
    if (!walletAddress) return alert("지갑을 먼저 연결하세요!");
    if (votingStates[candidateIndex]) return; // 중복 실행 방지

    setVotingStates(prev => ({ ...prev, [candidateIndex]: true }));
    
    try {
      // 투표 트랜잭션 준비
      const res = await fetch("http://localhost:4000/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pollId: id,
          candidateIndex,
          amount: parseInt(amount),
          voterAddress: walletAddress
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`투표 준비 실패: ${data.message}`);
        return;
      }

      // MetaMask로 트랜잭션 서명 및 전송
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      // 토큰 승인 (필요한 경우)
      const tokenContract = new ethers.Contract(
        poll.requiredToken,
        ["function approve(address spender, uint256 amount) returns (bool)"],
        signer
      );
      
      const decimals = 18; // VotingToken은 18 decimals
      const voteAmount = ethers.parseUnits(amount.toString(), decimals);
      
      // 토큰 승인
      const approveTx = await tokenContract.approve(
        "0xDB06DBC720F23080A6B3A5e0482979AB36D53140", // VotingSystem 컨트랙트
        voteAmount
      );
      await approveTx.wait();
      
      // 투표 트랜잭션 전송
      const votingSystem = new ethers.Contract(
        "0xDB06DBC720F23080A6B3A5e0482979AB36D53140",
        ["function vote(bytes32 pollId, uint256 candidateIndex, uint256 amount)"],
        signer
      );
      
      const voteTx = await votingSystem.vote(id, candidateIndex, voteAmount);
      const voteReceipt = await voteTx.wait();
      
      alert("투표 완료!");
      setLastTxHash(voteTx.hash);
      fetchPoll(); // 투표 결과 갱신
      setAmount("");
    } catch (err) {
      console.error("투표 실패:", err);
      alert("투표 중 오류가 발생했습니다.");
    } finally {
      setVotingStates(prev => ({ ...prev, [candidateIndex]: false }));
    }
  };

  if (loading) return <div>투표를 불러오는 중...</div>;
  if (!poll) return <div>투표를 찾을 수 없습니다.</div>;

  return (
    <div style={{ padding: 20 }}>
      <h2>{poll.title}</h2>
      <p>마감일: {new Date(poll.deadline * 1000).toLocaleString()}</p>
      <p>요구 토큰: {poll.requiredMint}</p>
      <p>생성자: {poll.owner}</p>

      {!walletAddress ? (
        <button 
          onClick={connectWallet}
          disabled={isConnecting}
          style={{ 
            opacity: isConnecting ? 0.6 : 1,
            cursor: isConnecting ? 'not-allowed' : 'pointer'
          }}
        >
          {isConnecting ? '연결 중...' : 'MetaMask 지갑 연결'}
        </button>
      ) : (
        <p>💳 연결된 지갑: <strong>{walletAddress}</strong></p>
      )}

      <input
        placeholder="투표할 Token 양"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      /><br />

      {lastTxHash && <TransactionLink txHash={lastTxHash} />}

      <h3>후보자 목록</h3>
      {poll.candidates.map((c, idx) => (
        <div key={idx}>
          <span>{c} (투표수: {poll.votes[idx]})</span>
          {walletAddress && (
            <button 
              onClick={() => handleVote(idx)}
              disabled={votingStates[idx]}
              style={{ 
                opacity: votingStates[idx] ? 0.6 : 1,
                cursor: votingStates[idx] ? 'not-allowed' : 'pointer'
              }}
            >
              {votingStates[idx] ? '처리 중...' : '투표'}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}