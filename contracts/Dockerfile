FROM node:18

WORKDIR /app

COPY contracts/package.json contracts/package-lock.json ./
RUN npm install

COPY contracts ./contracts
COPY contracts/scripts ./scripts
COPY contracts/hardhat.config.js ./

# 배포 스크립트 실행을 위한 엔트리포인트 예시
# (기존 CMD는 유지, 배포용 명령은 docker-compose에서 override)
# 예시: docker-compose run --rm contract-deployer npx hardhat run scripts/deploy.js --network polygon 