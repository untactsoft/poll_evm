// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./VotingToken.sol";

/**
 * @title VotingSystem
 * @dev 토큰 기반 투표 시스템 컨트랙트
 */
contract VotingSystem is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    
    struct Poll {
        string title;
        string[] candidates;
        uint256[] votes;
        uint256 deadline;
        address requiredToken;
        address creator;
        bool isActive;
        mapping(address => bool) hasVoted;
        mapping(address => uint256) voterAmount;
    }
    
    // Poll ID => Poll 정보
    mapping(bytes32 => Poll) public polls;
    
    // Poll ID 목록
    bytes32[] public pollIds;
    
    // 이벤트
    event PollCreated(bytes32 indexed pollId, string title, address creator);
    event VoteCast(bytes32 indexed pollId, address indexed voter, uint256 candidateIndex, uint256 amount);
    event PollEnded(bytes32 indexed pollId, uint256[] finalVotes);
    
    constructor() Ownable(msg.sender) {}
    
    /**
     * @dev 새로운 투표를 생성합니다
     * @param title 투표 제목
     * @param candidates 후보자 목록
     * @param deadline 마감 시간 (Unix timestamp)
     * @param requiredToken 투표에 필요한 토큰 컨트랙트 주소
     */
    function createPoll(
        string memory title,
        string[] memory candidates,
        uint256 deadline,
        address requiredToken
    ) public returns (bytes32) {
        require(bytes(title).length > 0, "Title cannot be empty");
        require(candidates.length >= 2, "At least 2 candidates required");
        require(deadline > block.timestamp, "Deadline must be in the future");
        require(requiredToken != address(0), "Invalid token address");
        
        bytes32 pollId = keccak256(abi.encodePacked(
            title,
            block.timestamp,
            msg.sender
        ));
        
        require(polls[pollId].creator == address(0), "Poll already exists");
        
        Poll storage newPoll = polls[pollId];
        newPoll.title = title;
        newPoll.candidates = candidates;
        newPoll.votes = new uint256[](candidates.length);
        newPoll.deadline = deadline;
        newPoll.requiredToken = requiredToken;
        newPoll.creator = msg.sender;
        newPoll.isActive = true;
        
        pollIds.push(pollId);
        
        emit PollCreated(pollId, title, msg.sender);
        return pollId;
    }
    
    /**
     * @dev 투표를 진행합니다
     * @param pollId 투표 ID
     * @param candidateIndex 후보자 인덱스
     * @param amount 투표할 토큰 양
     */
    function vote(
        bytes32 pollId,
        uint256 candidateIndex,
        uint256 amount
    ) public nonReentrant {
        Poll storage poll = polls[pollId];
        require(poll.creator != address(0), "Poll does not exist");
        require(poll.isActive, "Poll is not active");
        require(block.timestamp < poll.deadline, "Poll has ended");
        require(candidateIndex < poll.candidates.length, "Invalid candidate index");
        require(amount > 0, "Amount must be greater than 0");
        // 토큰 컨트랙트에 보관
        IERC20 token = IERC20(poll.requiredToken);
        require(token.balanceOf(msg.sender) >= amount, "Insufficient token balance");
        token.safeTransferFrom(msg.sender, address(this), amount);
        // 투표 기록
        poll.votes[candidateIndex] += amount;
        emit VoteCast(pollId, msg.sender, candidateIndex, amount);
    }
    
    /**
     * @dev 투표를 종료합니다
     * @param pollId 투표 ID
     */
    function endPoll(bytes32 pollId) public {
        Poll storage poll = polls[pollId];
        require(poll.creator != address(0), "Poll does not exist");
        require(poll.isActive, "Poll is already ended");
        require(msg.sender == poll.creator || msg.sender == owner(), "Not authorized");
        
        poll.isActive = false;
        
        emit PollEnded(pollId, poll.votes);
    }
    
    /**
     * @dev 투표 정보를 조회합니다
     * @param pollId 투표 ID
     */
    function getPoll(bytes32 pollId) public view returns (
        string memory title,
        string[] memory candidates,
        uint256[] memory votes,
        uint256 deadline,
        address requiredToken,
        address creator,
        bool isActive
    ) {
        Poll storage poll = polls[pollId];
        require(poll.creator != address(0), "Poll does not exist");
        
        return (
            poll.title,
            poll.candidates,
            poll.votes,
            poll.deadline,
            poll.requiredToken,
            poll.creator,
            poll.isActive
        );
    }
    
    /**
     * @dev 사용자의 투표 여부를 확인합니다
     * @param pollId 투표 ID
     * @param voter 투표자 주소
     */
    function hasVoted(bytes32 pollId, address voter) public view returns (bool) {
        return polls[pollId].hasVoted[voter];
    }
    
    /**
     * @dev 사용자의 투표 양을 확인합니다
     * @param pollId 투표 ID
     * @param voter 투표자 주소
     */
    function getVoterAmount(bytes32 pollId, address voter) public view returns (uint256) {
        return polls[pollId].voterAmount[voter];
    }
    
    /**
     * @dev 모든 투표 ID 목록을 반환합니다
     */
    function getAllPollIds() public view returns (bytes32[] memory) {
        return pollIds;
    }
    
    /**
     * @dev 컨트랙트에 보관된 토큰을 출금합니다 (소유자만)
     * @param token 토큰 컨트랙트 주소
     * @param to 받는 주소
     * @param amount 출금할 양
     */
    function withdrawTokens(address token, address to, uint256 amount) public onlyOwner {
        IERC20(token).safeTransfer(to, amount);
    }
    
    /**
     * @dev 컨트랙트에 보관된 ETH를 출금합니다 (소유자만)
     * @param to 받는 주소
     * @param amount 출금할 양
     */
    function withdrawETH(address payable to, uint256 amount) public onlyOwner {
        require(to != address(0), "Invalid address");
        require(amount <= address(this).balance, "Insufficient balance");
        to.transfer(amount);
    }
} 