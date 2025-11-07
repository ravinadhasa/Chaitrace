import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy, log } = hre.deployments;

  const d = await deploy("FreshLedgerFHE", {
    contract: "contracts/FreshLedgerFHE.sol:FreshLedgerFHE",
    from: deployer,
    args: [deployer],
    log: true,
  });

  log(`FreshLedgerFHE deployed at ${d.address}`);
};

export default func;
func.id = "deploy_freshledger_fhe";
func.tags = ["FreshLedgerFHE"];


