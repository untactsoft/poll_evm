require('dotenv').config();
const { ethers } = require('ethers');

async function main() {
  // 환경변수에서 RPC URL, 컨트랙트 주소, 프라이빗키 읽기
  const rpcUrl = process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com';
  const contractAddress = process.env.VOTING_SYSTEM_ADDRESS;
  const privateKey = process.env.PRIVATE_KEY;

  if (!contractAddress) throw new Error('VOTING_SYSTEM_ADDRESS 환경변수가 필요합니다');
  if (!privateKey) throw new Error('PRIVATE_KEY 환경변수가 필요합니다');

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);

  const abi = [
    'function getAllPollIds() view returns (bytes32[])'
  ];
  const contract = new ethers.Contract(contractAddress, abi, wallet);

  const pollIds = await contract.getAllPollIds();
  console.log('Poll IDs:', pollIds);
}

main().catch(console.error); 