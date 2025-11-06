import React, { useEffect, useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Alert,
  Spinner,
  Badge,
} from "react-bootstrap";
import {
  FaWallet,
  FaPaperPlane,
  FaQrcode,
  FaCopy,
  FaCheck,
} from "react-icons/fa";
import Web3 from "web3";
import Header from "../../components/header";
import Footer from "../../components/footer";
import "./index.css";

function Wallet() {
  const [web3, setWeb3] = useState(null);
  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState("0");
  const [networkId, setNetworkId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Send ETH form state
  const [recipientAddress, setRecipientAddress] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [txHash, setTxHash] = useState("");

  // UI state
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("send"); // send or receive

  // Check if MetaMask is installed
  const isMetaMaskInstalled = () => {
    return typeof window.ethereum !== "undefined";
  };

  // Connect to MetaMask wallet
  const connectWallet = async () => {
    setIsConnecting(true);
    setError("");

    try {
      if (!isMetaMaskInstalled()) {
        throw new Error(
          "MetaMask is not installed. Please install MetaMask browser extension."
        );
      }

      // Request account access
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      // Initialize Web3
      const web3Instance = new Web3(window.ethereum);
      setWeb3(web3Instance);

      // Get network ID
      const netId = await web3Instance.eth.net.getId();
      setNetworkId(Number(netId));

      // Set account
      const currentAccount = accounts[0];
      setAccount(currentAccount);

      // Get balance
      await updateBalance(web3Instance, currentAccount);

      setSuccess("Wallet connected successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error connecting wallet:", err);
      setError(err.message || "Failed to connect wallet");
    } finally {
      setIsConnecting(false);
    }
  };

  // Update balance
  const updateBalance = async (web3Instance, address) => {
    try {
      const balanceWei = await web3Instance.eth.getBalance(address);
      const balanceEth = web3Instance.utils.fromWei(balanceWei, "ether");
      setBalance(parseFloat(balanceEth).toFixed(6));
    } catch (err) {
      console.error("Error fetching balance:", err);
      setError("Failed to fetch balance");
    }
  };

  // Send ETH transaction
  const sendTransaction = async (e) => {
    e.preventDefault();
    setIsSending(true);
    setError("");
    setSuccess("");
    setTxHash("");

    try {
      // Validate inputs
      if (!recipientAddress || !sendAmount) {
        throw new Error("Please fill in all fields");
      }

      if (!web3.utils.isAddress(recipientAddress)) {
        throw new Error("Invalid recipient address");
      }

      const amount = parseFloat(sendAmount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error("Invalid amount");
      }

      if (amount > parseFloat(balance)) {
        throw new Error("Insufficient balance");
      }

      // Convert amount to Wei
      const amountWei = web3.utils.toWei(sendAmount, "ether");

      // Estimate gas
      const gasEstimate = await web3.eth.estimateGas({
        from: account,
        to: recipientAddress,
        value: amountWei,
      });

      // Send transaction
      const tx = await web3.eth.sendTransaction({
        from: account,
        to: recipientAddress,
        value: amountWei,
        gas: gasEstimate,
      });

      setTxHash(tx.transactionHash);
      setSuccess(
        `Transaction successful! Hash: ${tx.transactionHash.substring(
          0,
          10
        )}...`
      );

      // Clear form
      setRecipientAddress("");
      setSendAmount("");

      // Update balance after transaction
      setTimeout(() => updateBalance(web3, account), 2000);
    } catch (err) {
      console.error("Transaction error:", err);
      setError(err.message || "Transaction failed");
    } finally {
      setIsSending(false);
    }
  };

  // Copy address to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Format address for display
  const formatAddress = (address) => {
    if (!address) return "";
    return `${address.substring(0, 6)}...${address.substring(
      address.length - 4
    )}`;
  };

  // Get network name
  const getNetworkName = (id) => {
    const networks = {
      1: "Ethereum Mainnet",
      3: "Ropsten Testnet",
      4: "Rinkeby Testnet",
      5: "Goerli Testnet",
      11155111: "Sepolia Testnet",
      137: "Polygon Mainnet",
      80001: "Polygon Mumbai",
      56: "BSC Mainnet",
      97: "BSC Testnet",
    };
    return networks[id] || `Network ID: ${id}`;
  };

  // Listen for account changes
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          if (web3) {
            updateBalance(web3, accounts[0]);
          }
        } else {
          setAccount("");
          setBalance("0");
        }
      });

      window.ethereum.on("chainChanged", () => {
        window.location.reload();
      });
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners("accountsChanged");
        window.ethereum.removeAllListeners("chainChanged");
      }
    };
  }, [web3]);

  return (
    <div className="wallet-page">
      <div className="wallet-header-section">
        <Header />
      </div>

      <div className="wallet-content">
        <Container className="py-5">
          <Row className="justify-content-center">
            <Col lg={10}>
              <div className="text-center mb-4">
                <h1 className="wallet-title">
                  <FaWallet className="me-2" />
                  ETH Wallet
                </h1>
                <p className="wallet-subtitle">Manage your Ethereum wallet</p>
              </div>

              {/* Alert Messages */}
              {error && (
                <Alert
                  variant="danger"
                  dismissible
                  onClose={() => setError("")}
                >
                  {error}
                </Alert>
              )}
              {success && (
                <Alert
                  variant="success"
                  dismissible
                  onClose={() => setSuccess("")}
                >
                  {success}
                </Alert>
              )}

              {/* Connect Wallet Section */}
              {!account ? (
                <Card className="wallet-card connect-card text-center">
                  <Card.Body className="p-5">
                    <FaWallet size={60} className="wallet-icon mb-3" />
                    <h3 className="connect-title">Connect Your Wallet</h3>
                    <p className="connect-text mb-4">
                      Connect your MetaMask wallet to get started
                    </p>
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={connectWallet}
                      disabled={isConnecting || !isMetaMaskInstalled()}
                    >
                      {isConnecting ? (
                        <>
                          <Spinner
                            as="span"
                            animation="border"
                            size="sm"
                            className="me-2"
                          />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <FaWallet className="me-2" />
                          Connect MetaMask
                        </>
                      )}
                    </Button>
                    {!isMetaMaskInstalled() && (
                      <div className="mt-3">
                        <Alert variant="warning">
                          MetaMask not detected.
                          <a
                            href="https://metamask.io/download/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ms-2"
                          >
                            Install MetaMask
                          </a>
                        </Alert>
                      </div>
                    )}
                  </Card.Body>
                </Card>
              ) : (
                <>
                  {/* Wallet Info Card */}
                  <Card className="wallet-card mb-4">
                    <Card.Body>
                      <Row className="align-items-center">
                        <Col md={6}>
                          <div className="wallet-info">
                            <small className="text-muted">Wallet Address</small>
                            <div className="d-flex align-items-center mt-1">
                              <h5 className="mb-0 me-2">
                                {formatAddress(account)}
                              </h5>
                              <Button
                                variant="outline-secondary"
                                size="sm"
                                onClick={copyToClipboard}
                                title="Copy full address"
                              >
                                {copied ? <FaCheck /> : <FaCopy />}
                              </Button>
                            </div>
                            <Badge bg="info" className="mt-2">
                              {getNetworkName(networkId)}
                            </Badge>
                          </div>
                        </Col>
                        <Col md={6} className="text-md-end mt-3 mt-md-0">
                          <div className="balance-section">
                            <small className="text-muted">Balance</small>
                            <h2 className="balance-amount mb-0">
                              {balance} <span className="currency">ETH</span>
                            </h2>
                            <Button
                              variant="link"
                              size="sm"
                              onClick={() => updateBalance(web3, account)}
                              className="refresh-btn"
                            >
                              Refresh
                            </Button>
                          </div>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>

                  {/* Transaction Tabs */}
                  <Card className="wallet-card">
                    <Card.Header>
                      <div className="tab-buttons">
                        <Button
                          variant={
                            activeTab === "send" ? "primary" : "outline-primary"
                          }
                          onClick={() => setActiveTab("send")}
                          className="me-2"
                        >
                          <FaPaperPlane className="me-2" />
                          Send ETH
                        </Button>
                        <Button
                          variant={
                            activeTab === "receive"
                              ? "primary"
                              : "outline-primary"
                          }
                          onClick={() => setActiveTab("receive")}
                        >
                          <FaQrcode className="me-2" />
                          Receive ETH
                        </Button>
                      </div>
                    </Card.Header>
                    <Card.Body className="p-4">
                      {activeTab === "send" ? (
                        <div className="send-section">
                          <h4 className="mb-4">Send Ethereum</h4>
                          <Form onSubmit={sendTransaction}>
                            <Form.Group className="mb-3">
                              <Form.Label>Recipient Address</Form.Label>
                              <Form.Control
                                type="text"
                                placeholder="0x..."
                                value={recipientAddress}
                                onChange={(e) =>
                                  setRecipientAddress(e.target.value)
                                }
                                disabled={isSending}
                              />
                              <Form.Text className="text-muted">
                                Enter the Ethereum address of the recipient
                              </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                              <Form.Label>Amount (ETH)</Form.Label>
                              <Form.Control
                                type="number"
                                step="0.000001"
                                placeholder="0.0"
                                value={sendAmount}
                                onChange={(e) => setSendAmount(e.target.value)}
                                disabled={isSending}
                              />
                              <Form.Text className="text-muted">
                                Available balance: {balance} ETH
                              </Form.Text>
                            </Form.Group>

                            <div className="d-grid gap-2">
                              <Button
                                variant="primary"
                                size="lg"
                                type="submit"
                                disabled={
                                  isSending || !recipientAddress || !sendAmount
                                }
                              >
                                {isSending ? (
                                  <>
                                    <Spinner
                                      as="span"
                                      animation="border"
                                      size="sm"
                                      className="me-2"
                                    />
                                    Sending Transaction...
                                  </>
                                ) : (
                                  <>
                                    <FaPaperPlane className="me-2" />
                                    Send ETH
                                  </>
                                )}
                              </Button>
                            </div>
                          </Form>

                          {txHash && (
                            <Alert variant="info" className="mt-3">
                              <strong>Transaction Hash:</strong>
                              <div className="text-break small mt-1">
                                {txHash}
                              </div>
                              <a
                                href={`https://etherscan.io/tx/${txHash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline-info mt-2"
                              >
                                View on Etherscan
                              </a>
                            </Alert>
                          )}
                        </div>
                      ) : (
                        <div className="receive-section">
                          <h4 className="mb-4">Receive Ethereum</h4>
                          <div className="text-center">
                            <p className="receive-subtitle mb-4">
                              Share your wallet address to receive ETH
                            </p>
                            <div className="address-display p-4 bg-light rounded">
                              <FaWallet
                                size={40}
                                className="wallet-icon mb-3"
                              />
                              <div className="address-text">
                                <code className="fs-6">{account}</code>
                              </div>
                              <Button
                                variant="primary"
                                className="mt-3"
                                onClick={copyToClipboard}
                              >
                                {copied ? (
                                  <>
                                    <FaCheck className="me-2" />
                                    Copied!
                                  </>
                                ) : (
                                  <>
                                    <FaCopy className="me-2" />
                                    Copy Address
                                  </>
                                )}
                              </Button>
                            </div>
                            <Alert
                              variant="warning"
                              className="mt-4 text-start"
                            >
                              <strong>Important:</strong> Only send Ethereum
                              (ETH) to this address. Sending other tokens may
                              result in permanent loss.
                            </Alert>
                          </div>
                        </div>
                      )}
                    </Card.Body>
                  </Card>

                  {/* Disconnect Button */}
                  <div className="text-center mt-4">
                    <Button
                      variant="outline-secondary"
                      onClick={() => {
                        setAccount("");
                        setBalance("0");
                        setWeb3(null);
                        setRecipientAddress("");
                        setSendAmount("");
                        setTxHash("");
                      }}
                    >
                      Disconnect Wallet
                    </Button>
                  </div>
                </>
              )}
            </Col>
          </Row>
        </Container>
      </div>

      <Footer />
    </div>
  );
}

export default Wallet;
