/*
 * SPDX-License-Identifier: Apache-2.0
 */

'use strict';

const { Gateway, Wallets } = require('fabric-network');
const FabricCAServices = require('fabric-ca-client');
const fs = require('fs');
const path = require('path');

async function main() {
    try {
        // Load connection profile
        const ccpPath = path.resolve(__dirname, '../../fabric-samples', 'test-network', 'organizations', 'peerOrganizations', 'org1.example.com', 'connection-org1.json');
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        // Create CA client
        const caURL = ccp.certificateAuthorities['ca.org1.example.com'].url;
        const ca = new FabricCAServices(caURL);

        // Create wallet for managing identities
        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);
        console.log(`Wallet path: ${walletPath}`);

        // Check for patient identity
        const userId = 'Patient-A001';
        const userIdentity = await wallet.get(userId);
        if (userIdentity) {
            console.log(`An identity for the user "${userId}" already exists in the wallet`);
        } else {
            // Check admin
            const adminIdentity = await wallet.get('hospitalAdmin');
            if (!adminIdentity) {
                console.log('An identity for the admin user "hospitalAdmin" does not exist in the wallet');
                console.log('Run the enrollAdmin.js application before retrying');
                return;
            }

            const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
            const adminUser = await provider.getUserContext(adminIdentity, 'hospitalAdmin');

            // Register new patient
            const secret = await ca.register({
                affiliation: 'org1.department1',
                enrollmentID: userId,
                role: 'client',
                attrs: [
                    { name: 'role', value: 'patient', ecert: true },
                    { name: 'uuid', value: userId, ecert: true }
                ],
            }, adminUser);

            const enrollment = await ca.enroll({
                enrollmentID: userId,
                enrollmentSecret: secret,
                attr_reqs: [{ name: "role", optional: false }, { name: "uuid", optional: false }]
            });

            const x509Identity = {
                credentials: {
                    certificate: enrollment.certificate,
                    privateKey: enrollment.key.toBytes(),
                },
                mspId: 'Org1MSP',
                type: 'X.509',
            };
            await wallet.put(userId, x509Identity);
            console.log(`✅ Successfully registered and enrolled patient "${userId}"`);
        }

        // Connect to network
        const gateway = new Gateway();
        await gateway.connect(ccp, { wallet, identity: userId, discovery: { enabled: true, asLocalhost: true } });

        const network = await gateway.getNetwork('mychannel');
        const contract = network.getContract('test01');

        // Prepare patient args
        const args = {
            patientId: "Patient-A001",
            name: "Alice Doe",
            dob: "1990-02-10",
            city: "Dublin"
        };

        console.log("Submitting onboardPatient transaction with args:", args);
        const result = await contract.submitTransaction('onboardPatient', JSON.stringify(args));
        console.log("✅ Onboard Patient Transaction Result:", result.toString());

        await gateway.disconnect();

    } catch (error) {
        console.error(`❌ Failed to onboard patient: ${error}`);
        process.exit(1);
    }
}

main();
