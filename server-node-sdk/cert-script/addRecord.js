/*
 * SPDX-License-Identifier: Apache-2.0
 */

'use strict';

const { Gateway, Wallets } = require('fabric-network');
const fs = require('fs');
const path = require('path');

async function main() {
    try {
        // Load connection profile
        const ccpPath = path.resolve(__dirname, '../../fabric-samples', 'test-network', 'organizations', 'peerOrganizations', 'org1.example.com', 'connection-org1.json');
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        // Setup wallet
        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);
        console.log(`Wallet path: ${walletPath}`);

        // Use the doctor's identity
        const userId = 'Doctor-Habib01';
        const userIdentity = await wallet.get(userId);
        if (!userIdentity) {
            console.log(`❌ No identity found for ${userId} in wallet`);
            console.log('Please run onboardDoctor.js first.');
            return;
        }

        // Connect to Fabric network
        const gateway = new Gateway();
        await gateway.connect(ccp, {
            wallet,
            identity: userId,
            discovery: { enabled: true, asLocalhost: true },
        });

        const network = await gateway.getNetwork('mychannel');
        const contract = network.getContract('test01'); // ✅ Replace with your chaincode name if different

        // Prepare the arguments for the transaction
        const args = {
            patientId: "Patient-A001",
            diagnosis: "Type 2 Diabetes - Controlled",
            prescription: "Metformin 500mg twice daily"
        };

        console.log("📤 Submitting transaction 'addRecord' with args:", args);

        // Submit the transaction
        const result = await contract.submitTransaction('addRecord', JSON.stringify(args));

        console.log("✅ Transaction successful:", result.toString());

        await gateway.disconnect();

    } catch (error) {
        console.error(`❌ Failed to add record: ${error}`);
        process.exit(1);
    }
}

main();
