# Blooming Race Polygon Voting dApp - 프로젝트 가이드

## 📁 프로젝트 구조
```
├── contracts/     # 스마트컨트랙트 & 배포
├── backend/       # Express API 서버  
├── frontend/      # Next.js 프론트엔드
└── docker-compose.yml
```

## 🚀 빠른 시작



### 1. 환경변수 설정
**루트 .env**
```env
POLYGON_RPC_URL=your_polygon_rpc_url
PRIVATE_KEY=your_private_key
```

**backend/.env**
```env
POLYGON_RPC_URL=your_polygon_rpc_url
SERVER_PRIVATE_KEY=your_private_key
VOTING_TOKEN_ADDRESS=deployed_token_address
VOTING_SYSTEM_ADDRESS=deployed_system_address
```

**frontend/.env**
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_POLYGON_RPC_URL=your_polygon_rpc_url
NEXT_PUBLIC_VOTING_TOKEN_ADDRESS=deployed_token_address
NEXT_PUBLIC_VOTING_SYSTEM_ADDRESS=deployed_system_address
# Default Values
NEXT_PUBLIC_DEFAULT_POINT_CHARGE_AMOUNT=100
NEXT_PUBLIC_DEFAULT_VOTE_AMOUNT=1
NEXT_PUBLIC_DEFAULT_INITIAL_POINTS=1000
# Network Configuration
NEXT_PUBLIC_POLYGON_CHAIN_ID=0x89 
```

### 2. 컨트랙트 배포
```bash
# 토큰 컨트랙트 배포
 docker-compose run --rm -e DEPLOY_TARGET=token contract-deployer npx hardhat run scripts/deploy.js --network polygon

# 시스템 컨트랙트 배포  
 docker-compose run --rm -e DEPLOY_TARGET=system contract-deployer npx hardhat run scripts/deploy.js --network polygon
```

### 3. 서비스 실행
```bash
docker-compose up --build
```

## 🌐 접속 주소
- **프론트엔드**: http://localhost:3000
- **백엔드**: http://localhost:4000
- **관리자**: http://localhost:3000/admin
- **사용자**: http://localhost:3000/user

## 📋 주요 기능

### 관리자 기능
- 투표 생성 (제목, 후보자, 마감일)
- 투표 목록 조회
- 토큰 출금

### 사용자 기능  
- MetaMask 연결
- 포인트 충전
- 토큰 교환
- 투표 참여
- 결과 확인


### 컨테이너 로그 확인
```bash
docker-compose logs [service_name]
```

## 📝 참고사항
- 실제 POL 필요 (메인넷 배포 , 투표 참여시)
- 컨트랙트 주소 변경 시 backend/.env, frontend/.env 모두 업데이트
- 환경변수 파일은 .gitignore에 포함됨 
- 퍼블릭노드를 사용하여 네트웍크가 불안정할수있습니다. 조회가 안될때는 리플래쉬 해봐 주세요.(현재 사용중 노드: https://polygon-bor-rpc.publicnode.com)  기본 노드:  https://polygon-rpc.com


테스트 계정 
1.metamask 계정을 import한다
2.네트워크를 polygon mainnet으로 바꾼다. 

관리자(vote contract , vote token) 생성 
PRIVATE_KEY=9722365b51be0b68dd2ea1c41676dc00880f2d8375a76d89d72f8302fa8bc125 
ADDRESS=0xf0bf593144654efE4e6a802d3b04D25060067cEA

사용자 테스트 투표참여 계정
PRIVATE_KEY=f7fa53f0742632c121aa395e16eced949be30b149d479de8c285da14041f6aed
ADDRES=0x2305D22359E93fCbb31f06C2E52f709798602e64



