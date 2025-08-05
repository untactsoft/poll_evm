const express = require('express');
const redis = require('redis');
const { ethers } = require('ethers');
const fs = require('fs');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// API Configuration
const API_PORT = process.env.API_PORT || 4000;
const API_HOST = process.env.API_HOST || '0.0.0.0';

const redisClient = redis.createClient({ url: process.env.REDIS_URL || 'redis://redis:6379' });
redisClient.connect();

// Polygon 메인넷 RPC URL
const POLYGON_RPC_URL = process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com';
const provider = new ethers.JsonRpcProvider(POLYGON_RPC_URL);

// 서버 지갑 설정
const serverPrivateKey = process.env.SERVER_PRIVATE_KEY;
if (!serverPrivateKey) {
  throw new Error('SERVER_PRIVATE_KEY 환경변수가 필요합니다');
}
const serverWallet = new ethers.Wallet(serverPrivateKey, provider);

// Smart Contract Addresses
const VOTING_TOKEN_ADDRESS = process.env.VOTING_TOKEN_ADDRESS || '0x0000000000000000000000000000000000000000';
const VOTING_SYSTEM_ADDRESS = process.env.VOTING_SYSTEM_ADDRESS || '0x0000000000000000000000000000000000000000';

// Default Values
const DEFAULT_POINT_CHARGE_AMOUNT = parseInt(process.env.DEFAULT_POINT_CHARGE_AMOUNT) || 100;
const DEFAULT_INITIAL_POINTS = parseInt(process.env.DEFAULT_INITIAL_POINTS) || 1000;
const DEFAULT_VOTE_AMOUNT = parseInt(process.env.DEFAULT_VOTE_AMOUNT) || 1;

// ERC20 토큰 컨트랙트 ABI
const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)"
];

// VotingSystem 컨트랙트 ABI
const VOTING_SYSTEM_ABI = [
  "function createPoll(string title, string[] candidates, uint256 deadline, address requiredToken) returns (bytes32)",
  "function vote(bytes32 pollId, uint256 candidateIndex, uint256 amount)",
  "function getPoll(bytes32 pollId) view returns (string title, string[] candidates, uint256[] votes, uint256 deadline, address requiredToken, address creator, bool isActive)",
  "function getAllPollIds() view returns (bytes32[])",
  "function hasVoted(bytes32 pollId, address voter) view returns (bool)",
  "function getVoterAmount(bytes32 pollId, address voter) view returns (uint256)",
  "function endPoll(bytes32 pollId)",
  "event PollCreated(bytes32 indexed pollId, string title, address creator)",
  "event VoteCast(bytes32 indexed pollId, address indexed voter, uint256 candidateIndex, uint256 amount)"
];

// 컨트랙트 인스턴스 생성
const votingToken = new ethers.Contract(VOTING_TOKEN_ADDRESS, ERC20_ABI, serverWallet);
const votingSystem = new ethers.Contract(VOTING_SYSTEM_ADDRESS, VOTING_SYSTEM_ABI, serverWallet);

// 서버 주소 조회
app.get('/api/server-address', async (req, res) => {
  res.json({ address: serverWallet.address });
});

// 포인트 조회
app.get('/api/point/:wallet', async (req, res) => {
  let points = await redisClient.get(req.params.wallet);
  if (!points) {
    points = DEFAULT_INITIAL_POINTS;
    await redisClient.set(req.params.wallet, points);
  }
  res.json({ points });
});

// 포인트 충전
app.post('/api/point/charge/:wallet', async (req, res) => {
  const { amount = DEFAULT_POINT_CHARGE_AMOUNT } = req.body;
  const chargeAmount = parseInt(amount);
  
  if (isNaN(chargeAmount) || chargeAmount <= 0) {
    return res.status(400).json({ message: "유효하지 않은 충전 금액" });
  }

  try {
    let currentPoints = await redisClient.get(req.params.wallet);
    if (!currentPoints) {
      currentPoints = 1000;
    }
    
    const newPoints = parseInt(currentPoints) + chargeAmount;
    await redisClient.set(req.params.wallet, newPoints);
    
    res.json({ 
      message: `${chargeAmount}개 포인트 충전 완료`,
      previousPoints: parseInt(currentPoints),
      newPoints: newPoints,
      chargedAmount: chargeAmount
    });
  } catch (err) {
    console.error("포인트 충전 실패:", err);
    res.status(500).json({ message: "포인트 충전 실패", error: err.message });
  }
});

// 포인트 → 토큰 교환
app.post('/api/exchange', async (req, res) => {
  const { walletAddress, amount } = req.body;
  if (!walletAddress || !amount) {
    return res.status(400).json({ message: "walletAddress와 amount를 모두 입력하세요" });
  }

  const exchangeAmount = parseInt(amount);
  if (isNaN(exchangeAmount) || exchangeAmount <= 0) {
    return res.status(400).json({ message: "유효하지 않은 amount 값" });
  }

  let points = await redisClient.get(walletAddress);
  if (!points) points = 1000;
  points = parseInt(points);

  const cost = exchangeAmount; // 1:1 비율
  if (points < cost) {
    return res.status(400).json({ message: "포인트 부족" });
  }

  try {
    // 토큰 전송 (decimals 고려)
    const decimals = await votingToken.decimals();
    const transferAmount = ethers.parseUnits(exchangeAmount.toString(), decimals);
    
    const tx = await votingToken.transfer(walletAddress, transferAmount);
    await tx.wait();

    // 토큰 전송 성공 후 포인트 차감
    await redisClient.set(walletAddress, points - cost);

    console.log("✅ 토큰 전송 완료:", tx.hash);

    return res.json({
      message: `${exchangeAmount}개 토큰 전송 완료`,
      txHash: tx.hash,
      remainingPoints: points - cost,
    });
  } catch (err) {
    console.error("토큰 전송 실패:", err.stack || err);
    return res.status(500).json({ message: "토큰 전송 실패", error: err.message });
  }
});

// Poll 전체 조회 (스마트 컨트랙트에서)
app.get('/api/polls', async (req, res) => {
  try {
    const pollIds = await votingSystem.getAllPollIds();
    console.log("pollIds: ", pollIds);
    const pollPromises = pollIds.map(pollId =>
      votingSystem.getPoll(pollId)
        .then(poll => ({
          id: pollId,
          title: poll.title,
          candidates: poll.candidates,
          votes: poll.votes.map(v => v.toString()),
          deadline: poll.deadline.toString(),
          requiredToken: poll.requiredToken,
          creator: poll.creator,
          isActive: poll.isActive
        }))
        .catch(err => {
          console.error(`Poll ${pollId} 조회 실패:`, err);
          return null;
        })
    );
    const polls = (await Promise.all(pollPromises)).filter(Boolean);

    res.json({ polls });
  } catch (err) {
    console.error("투표 조회 실패:", err.stack || err);
    res.status(500).json({ message: "투표 조회 실패", error: err.message });
  }
});

// Poll 생성 (스마트 컨트랙트 사용)
app.post('/api/poll', async (req, res) => {
  const { title, candidates, deadline, requiredMint } = req.body;
  console.log('createPoll params:', {
    title,
    candidates,
    deadline,
    requiredMint
  });
  try {
    const tx = await votingSystem.createPoll(
      title,
      candidates,
      deadline,
      requiredMint,
      { gasLimit: 2000000 } // 필요에 따라 더 크게
    );
    const receipt = await tx.wait();

    // PollCreated 이벤트에서 pollId 추출
    const event = receipt.logs.find(log => {
      try {
        const parsed = votingSystem.interface.parseLog(log);
        return parsed.name === 'PollCreated';
      } catch {
        return false;
      }
    });

    const pollId = event ? event.args.pollId : null;

    res.json({ 
      message: '투표 생성 완료', 
      pollId,
      txHash: tx.hash
    });
  } catch (err) {
    console.error("투표 생성 실패:", err.stack || err);
    res.status(500).json({ message: "투표 생성 실패", error: err.message });
  }
});

// 투표 처리 (스마트 컨트랙트 사용)
app.post('/api/vote', async (req, res) => {
  const { pollId, candidateIndex, amount, voterAddress } = req.body;
  
  try {
    // 투표 의제 정보 확인
    const poll = await votingSystem.getPoll(pollId);
    if (!poll.isActive) {
      return res.status(400).json({ message: "투표가 종료되었습니다" });
    }

    if (Date.now() / 1000 > poll.deadline) {
      return res.status(400).json({ message: "투표 기간이 종료되었습니다" });
    }

    // 이미 투표했는지 확인
    const hasVoted = await votingSystem.hasVoted(pollId, voterAddress);
    if (hasVoted) {
      return res.status(400).json({ message: "이미 투표했습니다" });
    }

    // 토큰 잔액 확인
    const tokenContract = new ethers.Contract(poll.requiredToken, ERC20_ABI, provider);
    const balance = await tokenContract.balanceOf(voterAddress);
    const decimals = await tokenContract.decimals();
    const requiredAmount = ethers.parseUnits(amount.toString(), decimals);
    
    if (balance < requiredAmount) {
      return res.status(400).json({ message: "토큰 잔액 부족" });
    }

    // 서버에서 투표 트랜잭션 실행
    const tx = await votingSystem.vote(pollId, candidateIndex, requiredAmount);
    const receipt = await tx.wait();

    console.log("✅ 투표 완료:", tx.hash);

    res.json({ 
      message: "투표 완료",
      txHash: tx.hash
    });
  } catch (err) {
    console.error("투표 처리 실패:", err);
    res.status(500).json({ message: "투표 처리 실패", error: err.message });
  }
});

// 투표 결과 확인
app.get('/api/poll/:pollId', async (req, res) => {
  try {
    const poll = await votingSystem.getPoll(req.params.pollId);
    res.json({
      id: req.params.pollId,
      title: poll.title,
      candidates: poll.candidates,
      votes: poll.votes.map(v => v.toString()),
      deadline: poll.deadline.toString(),
      requiredToken: poll.requiredToken,
      creator: poll.creator,
      isActive: poll.isActive
    });
  } catch (err) {
    console.error("투표 결과 조회 실패:", err);
    res.status(500).json({ message: "투표 결과 조회 실패", error: err.message });
  }
});

// 투표 종료(중단) - 서버 지갑으로 처리
app.post('/api/end-poll', async (req, res) => {
  const { pollId } = req.body;
  if (!pollId) {
    return res.status(400).json({ message: 'pollId가 필요합니다' });
  }
  try {
    const tx = await votingSystem.endPoll(pollId);
    const receipt = await tx.wait();
    res.json({ message: '투표 종료 완료', txHash: tx.hash });
  } catch (err) {
    console.error('투표 종료 실패:', err);
    res.status(500).json({ message: '투표 종료 실패', error: err.message });
  }
});

app.listen(4000, () => console.log("✅ Backend running on port 4000"));