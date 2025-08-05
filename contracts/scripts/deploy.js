require("dotenv").config();
const { ethers } = require("hardhat");

// 환경변수에서 토큰 정보 읽기 (없으면 기본값 사용)
const TOKEN_NAME = process.env.TOKEN_NAME || "BLOOMINGGRACE";
const TOKEN_SYMBOL = process.env.TOKEN_SYMBOL || "BMG";
const TOKEN_INITIAL_SUPPLY = process.env.TOKEN_INITIAL_SUPPLY || "1000000"; // 단위: 토큰(정수)

// 사용법: .env 파일에 아래 항목 추가
// TOKEN_NAME=BLOOMINGGRACE
// TOKEN_SYMBOL=BMG
// TOKEN_INITIAL_SUPPLY=1000000

async function deployToken() {
  const initialSupply = ethers.parseUnits(TOKEN_INITIAL_SUPPLY, 18); // 18 decimals
  const VotingToken = await ethers.getContractFactory("VotingToken");
  const token = await VotingToken.deploy(TOKEN_NAME, TOKEN_SYMBOL, initialSupply);
  await token.waitForDeployment();
  console.log("VotingToken deployed to:", await token.getAddress());
  console.log(`Name: ${TOKEN_NAME}, Symbol: ${TOKEN_SYMBOL}, Initial Supply: ${TOKEN_INITIAL_SUPPLY}`);
}

async function deploySystem() {
  const VotingSystem = await ethers.getContractFactory("VotingSystem");
  const votingSystem = await VotingSystem.deploy();
  await votingSystem.waitForDeployment();
  console.log("VotingSystem deployed to:", await votingSystem.getAddress());
}

async function main() {
  const target = process.env.DEPLOY_TARGET;
  if (target === "token") {
    await deployToken();
  } else if (target === "system") {
    await deploySystem();
  } else {
    console.log("환경변수 DEPLOY_TARGET=token 또는 DEPLOY_TARGET=system 으로 지정하세요.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}); 