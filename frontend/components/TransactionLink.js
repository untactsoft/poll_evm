import React from 'react';

const TransactionLink = ({ txHash, network = 'polygon' }) => {
  if (!txHash) return null;

  const getExplorerUrl = (hash, network) => {
    switch (network) {
      case 'polygon':
        return `https://polygonscan.com/tx/${hash}`;
      case 'mumbai':
        return `https://mumbai.polygonscan.com/tx/${hash}`;
      default:
        return `https://polygonscan.com/tx/${hash}`;
    }
  };

  const explorerUrl = getExplorerUrl(txHash, network);

  return (
    <div style={{ 
      margin: '10px 0', 
      padding: '10px', 
      backgroundColor: '#f0f8ff', 
      border: '1px solid #007bff',
      borderRadius: '5px'
    }}>
      <strong>🔗 트랜잭션 확인:</strong>
      <br />
      <a 
        href={explorerUrl} 
        target="_blank" 
        rel="noopener noreferrer"
        style={{ 
          color: '#007bff', 
          textDecoration: 'none',
          wordBreak: 'break-all'
        }}
      >
        {txHash}
      </a>
      <br />
      <small style={{ color: '#666' }}>
        클릭하면 Polygonscan에서 트랜잭션을 확인할 수 있습니다.
      </small>
    </div>
  );
};

export default TransactionLink; 