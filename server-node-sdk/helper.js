'use strict';

const fs = require('fs');
const path = require('path');
const FabricCAServices = require('fabric-ca-client');
const { Wallets, Gateway } = require('fabric-network');


// const registerUser = async (adminID, doctorId, userID, userRole, args) => {
//     // const adminID = 'admin';
//     const orgID = 'Org1';
    
//     const ccpPath = path.resolve(__dirname, '..', 'fabric-samples','test-network', 'organizations', 'peerOrganizations', `${orgID}.example.com`.toLowerCase(), `connection-${orgID}.json`.toLowerCase());
//     const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
//     const orgMSP = ccp.organizations[orgID].mspid;

//     // Create a new CA client for interacting with the CA.
//     const caOrg = ccp.organizations[orgID].certificateAuthorities[0]
//     const caURL = ccp.certificateAuthorities[caOrg].url;
//     const ca = new FabricCAServices(caURL);

//     // Create a new file system based wallet for managing identities.
//     const walletPath = path.join(process.cwd(), 'wallet');
//     const wallet = await Wallets.newFileSystemWallet(walletPath);
//     console.log(`Wallet path: ${walletPath}`);

//     // Check to see if we've already enrolled the user.
//     const userIdentity = await wallet.get(userID);
//     if (userIdentity) {
//         console.log(`An identity for the user ${userID} already exists in the wallet.`);
//         return {
//             statusCode: 200,
//             message: `${userID} has already been enrolled.`
//         };
//     } else {
//         console.log(`An identity for the user ${userID} does not exist so creating one in the wallet.`);
//     }

//     // Check to see if we've already enrolled the admin user.
//     const adminIdentity = await wallet.get(adminID);
//     if (!adminIdentity) {
//         console.log(`An identity for the admin user ${adminID} does not exist in the wallet.`);
//         console.log('Run the enrollAdmin.js application before retrying.');
//         return {
//             statusCode: 200,
//             message: `An identity for the admin user does not exist in the wallet`
//         };
//     }

//     // build a user object for authenticating with the CA //Verify
//     const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
//     const adminUser = await provider.getUserContext(adminIdentity, adminID);

//     // Register the user, enroll the user, and import the new identity into the wallet.
//     // if affiliation is specified by client, the affiliation value must be configured in CA
//     const secret = await ca.register({
//         affiliation: `${orgID}.department1`.toLowerCase(), //TODO: as per affiliation in config .${userRole}
//         enrollmentID: userID,
//         role: 'client',
//         attrs: [
//             {name: 'role', value: userRole, ecert: true},           
//             {name: 'uuid', value: userID, ecert: true},           
//         ]
//     }, adminUser);
//     const enrollment = await ca.enroll({
//         enrollmentID: userID,
//         enrollmentSecret: secret,
//         attr_reqs: [
//             {name: 'role', optional: false},          
//             {name: 'uuid', optional: false},          
//         ]
//     });
//     const x509Identity = {
//         credentials: {
//             certificate: enrollment.certificate,
//             privateKey: enrollment.key.toBytes(),
//         },
//         mspId: orgMSP,
//         type: 'X.509',
//     };
//     await wallet.put(userID, x509Identity);
//     console.log(`Successfully registered and enrolled user ${userID} and imported it into the wallet`);
    
//      // Create a new gateway for connecting to our peer node.
//         const gateway = new Gateway();
//         await gateway.connect(ccp, { wallet, identity: doctorId, discovery: { enabled: true, asLocalhost: true } });

//         // Get the network (channel) our contract is deployed to.
//         const network = await gateway.getNetwork('mychannel');

//         // Get the contract from the network.
//         const contract = network.getContract('test01');

//         const args01 = {
//             patientId:userID,
//             hospitalName: args.hospitalName,
//             name:args.name,
//             city:args.city
//         }

//         const buffer = await contract.submitTransaction('onboardPatient', JSON.stringify(args01));
//         // Disconnect from the gateway.
//         gateway.disconnect();

//     return {
//         statusCode: 200,
//         userID: userID,
//         role: userRole,
//         message: `${userID} registered and enrolled successfully.`,
//         chaincodeRes: buffer.toString()
//     };
// }

// now supports optional hospitalId for doctor onboarding (used as caller identity)
const registerUser = async (adminID, doctorId, userID, userRole, args, hospitalId) => {
  const orgID = 'Org1';
  
  const ccpPath = path.resolve(__dirname, '..', 'fabric-samples','test-network', 'organizations', 'peerOrganizations', `${orgID}.example.com`.toLowerCase(), `connection-${orgID}.json`.toLowerCase());
  const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
  const orgMSP = ccp.organizations[orgID].mspid;

  const caOrg = ccp.organizations[orgID].certificateAuthorities[0];
  const caURL = ccp.certificateAuthorities[caOrg].url;
  const ca = new FabricCAServices(caURL);

  const walletPath = path.join(process.cwd(), 'wallet');
  const wallet = await Wallets.newFileSystemWallet(walletPath);
  console.log(`Wallet path: ${walletPath}`);

  const userIdentity = await wallet.get(userID);
  if (userIdentity) {
    console.log(`An identity for the user ${userID} already exists in the wallet.`);
    return { statusCode: 200, message: `${userID} has already been enrolled.` };
  }

  const adminIdentity = await wallet.get(adminID);
  if (!adminIdentity) {
    throw new Error(`Admin identity ${adminID} not found in wallet. Please run enrollAdmin.js`);
  }

  const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
  const adminUser = await provider.getUserContext(adminIdentity, adminID);

  const secret = await ca.register({
    affiliation: `${orgID}.department1`.toLowerCase(),
    enrollmentID: userID,
    role: 'client',
    attrs: [
      { name: 'role', value: userRole, ecert: true },
      { name: 'uuid', value: userID, ecert: true },
    ],
  }, adminUser);

  const enrollment = await ca.enroll({
    enrollmentID: userID,
    enrollmentSecret: secret,
    attr_reqs: [
      { name: 'role', optional: false },
      { name: 'uuid', optional: false },
    ],
  });

  // Debug: Print certificate for inspection
  console.log('🔍 Certificate received:');
  console.log(enrollment.certificate.split('\n').slice(0, 10).join('\n')); // First 10 lines
  
  // Extract attributes from certificate for easy access
  // Create base identity object
  let x509Identity = {
    credentials: {
      certificate: enrollment.certificate,
      privateKey: enrollment.key.toBytes(),
    },
    mspId: orgMSP,
    type: 'X.509',
  };

  // Find and decode attributes from certificate
  try {
    // Split certificate into lines and look for attributes
    const certLines = enrollment.certificate.split('\n');
    console.log('🔍 Searching for attributes in certificate...');
    
    // Attributes are typically encoded in a base64 extension
    const attrLines = certLines.filter(line => 
      line.includes('1.2.3.4.5.6.7.8') || // Standard Fabric attribute OID
      line.includes('CCoDBAUGBwgB')       // Common encoding pattern
    );
    
    if (attrLines.length > 0) {
      console.log('📋 Found potential attribute lines:', attrLines.length);
      
      for (const line of attrLines) {
        const base64Data = line.trim();
        const decoded = Buffer.from(base64Data, 'base64').toString('utf8');
        
        if (decoded.includes('"attrs"')) {
          const match = decoded.match(/{"attrs":([^}]+})/);
          if (match) {
            const attrs = JSON.parse(match[0]).attrs;
            x509Identity = {
              ...x509Identity,
              attrs  // Add decoded attributes to identity
            };
            console.log('✅ Successfully decoded attributes:', attrs);
            break;
          }
        }
      }
    } else {
      console.log('⚠️ No attribute lines found in certificate');
    }
  } catch (err) {
    console.warn('⚠️ Warning: Could not decode certificate attributes:', err.message);
    console.log('Certificate structure:', enrollment.certificate.substring(0, 500) + '...');
  }

  // Store the X.509 identity
  await wallet.put(userID, x509Identity);
  
  // Create and store user info in a separate JSON file
  const userInfo = {
    userId: userID,
    role: userRole,
    registeredAt: new Date().toISOString()
  };
  
  // Create users directory if it doesn't exist
  const usersDir = path.join(process.cwd(), 'users');
  if (!fs.existsSync(usersDir)) {
    fs.mkdirSync(usersDir);
  }
  
  // Store user info in a JSON file
  const userInfoPath = path.join(usersDir, `${userID}.json`);
  fs.writeFileSync(userInfoPath, JSON.stringify(userInfo, null, 2));
  
  console.log(`✅ Successfully registered and enrolled user ${userID} (${userRole}) and imported it into the wallet.`);
  console.log(`✅ Created user info file at ${userInfoPath}`);

  // -----------------------------------------
  // Connect to network to trigger chaincode
  // -----------------------------------------
  const gateway = new Gateway();

  // If doctorId exists → use doctor to onboard a patient
  // Else (doctor registration) → use admin to onboard doctor
  // Identity selection for submitting onboarding transactions:
  // - Onboard doctor: must be invoked by a hospital (caller must have role='hospital'). Use hospitalId if provided, otherwise adminID.
  // - Onboard patient: typically invoked by a doctor; if doctorId is provided use it, otherwise fall back to adminID.
  let connectIdentity = adminID;
  if (userRole === 'patient') {
    connectIdentity = doctorId || adminID;
  } else if (userRole === 'doctor') {
    // Prefer explicit hospitalId when provided
    connectIdentity = hospitalId || adminID;
  }

  console.log(`🔗 Connecting to network as: ${connectIdentity}`);

  await gateway.connect(ccp, {
    wallet,
    identity: connectIdentity,
    discovery: { enabled: true, asLocalhost: true },
  });

  const network = await gateway.getNetwork('mychannel');
  const contract = network.getContract('test01');

  if (userRole === 'patient') {
    // 🩺 Onboard Patient
    const args01 = {
      patientId: userID,
      hospitalName: args.hospitalName,
      name: args.name,
      city: args.city,
    };
    await contract.submitTransaction('onboardPatient', JSON.stringify(args01));
  } else if (userRole === 'doctor') {
    // 👨‍⚕️ Onboard Doctor
    const args02 = {
      doctorId: userID,
      hospitalName: args.hospitalName,
      name: args.name,
      city: args.city,
    };
    // capture ledger response
    var ledgerResponse = await contract.submitTransaction('onboardDoctor', JSON.stringify(args02));
    ledgerResponse = ledgerResponse.toString();
  }

  await gateway.disconnect();

  return {
    statusCode: 200,
    userID,
    role: userRole,
    message: `${userID} registered and enrolled successfully.`,
    ledgerResponse: ledgerResponse || null,
    credentials: {
      certificate: enrollment.certificate,
      privateKey: enrollment.key.toBytes(),
    },
  };
};


const login = async (userID) => {
    const orgID = 'Org1';

    const ccpPath = path.resolve(__dirname, '..', 'fabric-samples', 'test-network', 'organizations', 'peerOrganizations', `${orgID}.example.com`.toLowerCase(), `connection-${orgID}.json`.toLowerCase());
    const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

    // Create a new file system based wallet for managing identities.
    const walletPath = path.join(process.cwd(), 'wallet');
    const wallet = await Wallets.newFileSystemWallet(walletPath);
    console.log(`Wallet path: ${walletPath}`);

    // Check to see if we've already enrolled the user.
    const identity = await wallet.get(userID);
    if (!identity) {
        console.log(`An identity for the user ${userID} does not exist in the wallet`);
        console.log('Run the registerUser.js application before retrying');
        return {
            statusCode: 200,
            message: `An identity for the user ${userID} does not exist.`
        };
    }

    // Get user info from JSON file
    const userInfoPath = path.join(process.cwd(), 'users', `${userID}.json`);
    let userInfo;
    
    try {
        if (fs.existsSync(userInfoPath)) {
            userInfo = JSON.parse(fs.readFileSync(userInfoPath, 'utf8'));
        } else {
            console.log(`Warning: User info file not found for ${userID}`);
        }
    } catch (err) {
        console.warn(`Error reading user info file: ${err.message}`);
    }

    // Return user info including role if available
    return {
        statusCode: 200,
        userID: userID,
        ...(userInfo && {
            role: userInfo.role,
            registeredAt: userInfo.registeredAt
        }),
        message: `User login successful:: ${userID} .`
    };
}
// const onboardDoctor = async (adminID, userID, args) => {
//   try {
//     const orgID = "Org1";

//     // 📂 Load network configuration (connection profile)
//     const ccpPath = path.resolve(
//       __dirname,
//       "..",
//       "fabric-samples",
//       "test-network",
//       "organizations",
//       "peerOrganizations",
//       `${orgID}.example.com`.toLowerCase(),
//       `connection-${orgID}.json`.toLowerCase()
//     );
//     const ccp = JSON.parse(fs.readFileSync(ccpPath, "utf8"));
//     const orgMSP = ccp.organizations[orgID].mspid;

//     // 🧾 Setup CA
//     const caName = ccp.organizations[orgID].certificateAuthorities[0];
//     const caInfo = ccp.certificateAuthorities[caName];
//     const ca = new FabricCAServices(caInfo.url);

//     // 💼 Wallet setup
//     const walletPath = path.join(process.cwd(), "wallet");
//     const wallet = await Wallets.newFileSystemWallet(walletPath);
//     console.log(`Wallet path: ${walletPath}`);

//     // 🧠 Verify admin identity exists
//     const adminIdentity = await wallet.get(adminID);
//     if (!adminIdentity) {
//       throw new Error(
//         `Admin identity '${adminID}' not found in wallet. Run enrollAdmin.js first.`
//       );
//     }

//     // 🏗️ Provider and context for admin
//     const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
//     const adminUser = await provider.getUserContext(adminIdentity, adminID);

//     // 🩺 Check if doctor already exists
//     const existingIdentity = await wallet.get(userID);
//     if (existingIdentity) {
//       console.log(`Doctor ${userID} already exists in wallet.`);
//       return {
//         statusCode: 200,
//         message: `Doctor ${userID} already exists.`,
//       };
//     }

//     // 🔐 Register new doctor with attributes (ecert: true)
//     const secret = await ca.register(
//       {
//         enrollmentID: userID,
//         affiliation: `${orgID}.department1`,
//         role: "client",
//         attrs: [
//           { name: "role", value: "doctor", ecert: true },
//           { name: "uuid", value: userID, ecert: true },
//         ],
//       },
//       adminUser
//     );

//     // 🎫 Enroll and embed the attributes in certificate
//     const enrollment = await ca.enroll({
//       enrollmentID: userID,
//       enrollmentSecret: secret,
//       attr_reqs: [
//         { name: "role", optional: false },
//         { name: "uuid", optional: false },
//       ],
//     });

//     // 💾 Save doctor identity in wallet
//     const x509Identity = {
//       credentials: {
//         certificate: enrollment.certificate,
//         privateKey: enrollment.key.toBytes(),
//       },
//       mspId: orgMSP,
//       type: "X.509",
//     };
//     await wallet.put(userID, x509Identity);
//     console.log(`✅ Registered and enrolled doctor '${userID}' successfully.`);

//     // 🌐 Connect using admin identity to invoke onboarding on ledger
//     const gateway = new Gateway();
//     await gateway.connect(ccp, {
//       wallet,
//       identity: "hospitalAdmin", // admin triggers this, not doctor
//       discovery: { enabled: true, asLocalhost: true },
//     });

//     const network = await gateway.getNetwork("mychannel");
//     const contract = network.getContract("test01");

//     // 📦 Prepare chaincode args
//     const argsJSON = {
//       doctorId: userID,
//       hospitalName: args.hospitalName,
//       name: args.name,
//       city: args.city,
//     };

//     console.log("📤 Invoking chaincode: onboardDoctor", argsJSON);
//     const buffer = await contract.submitTransaction(
//       "onboardDoctor",
//       JSON.stringify(argsJSON)
//     );

//     console.log("✅ Onboard doctor transaction successful.");

//     await gateway.disconnect();

//     // Return response with credentials
//     return {
//       statusCode: 200,
//       message: `Doctor ${userID} onboarded successfully.`,
//       ledgerResponse: buffer.toString(),
//       credentials: {
//         certificate: enrollment.certificate,
//         privateKey: enrollment.key.toBytes(),
//       },
//     };
//   } catch (error) {
//     console.error("❌ Error in onboardDoctor helper:", error);
//     return {
//       statusCode: 500,
//       message: error.message,
//     };
//   }
// };



module.exports = {registerUser, login};
