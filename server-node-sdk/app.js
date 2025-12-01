'use strict';
const express = require('express');
const helper = require('./helper');
const jwt = require('jsonwebtoken');
const invoke = require('./invoke');
const query = require('./query');
const cors = require('cors');
const { Wallets } = require("fabric-network");
const path = require("path");
const crypto = require("crypto");
const fs = require('fs');
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// Load .env for local development (if present)
try {
    require('dotenv').config({ path: path.resolve(__dirname, '.env') });
} catch (err) {
    // not fatal; .env may be missing in production
}

// Quick sanity log (don't print secrets)
if (!process.env.EHR_BUCKET) {
    console.warn('⚠️  EHR_BUCKET environment variable is not set. Presign requests will fail.');
} else {
    console.log('EHR_BUCKET loaded from environment');
}


const app = express();
app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN
  }
});
app.use(express.json());
function authMiddleware(req, res, next) {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Token required" });

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ message: "Invalid token" });
    }
}

app.listen(5000, function () {
    console.log('Node SDK server is running on 5000 port :) ');
});

app.get('/status', async function (req, res, next) {
    res.send("Server is up.");
})
const JWT_SECRET = "EHR_SUPER_SECRET"; // store securely

const clean = (pem) =>
    pem
        // remove literal backslash-r sequences (e.g. "\\r")
        .replace(/\\r/g, "")
        // convert literal backslash-n sequences ("\\n") into real newlines
        .replace(/\\n/g, "\n")
        // remove any real carriage return characters (CR)
        .replace(/\r/g, "")
        // normalize consecutive newlines to a single \n
        .replace(/[\n\r]+/g, "\n")
        // strip PEM headers/footers
        .replace(/-----BEGIN PRIVATE KEY-----/g, "")
        .replace(/-----END PRIVATE KEY-----/g, "")
        .trim();




app.post("/s3/presign", async (req, res) => {
  try {
    const { filename, contentType } = req.body;
    if (!filename || !contentType) {
      return res.status(400).json({ message: "filename and contentType required" });
    }
        // Validate bucket config early and provide clear error to caller
        const bucket = process.env.EHR_BUCKET;
        const region = process.env.AWS_REGION || "us-east-1";

        if (!bucket) {
            console.error("presign error: EHR_BUCKET environment variable is not set");
            return res.status(500).json({ message: "EHR_BUCKET environment variable is not set on the server" });
        }

        const key = `patient-docs/${Date.now()}_${filename}`;
        const cmd = new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            ContentType: contentType,
        });

        const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 60 }); // 1 min
        const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
        res.json({ uploadUrl, fileUrl });
  } catch (e) {
    console.error("presign error:", e);
    res.status(500).json({ message: "Failed to create presigned URL" });
  }
});

app.post("/login", async (req, res) => {
    try {
        const { userId, privateKey } = req.body;

        const walletPath = path.join(process.cwd(), "wallet");
        const wallet = await Wallets.newFileSystemWallet(walletPath);
        const identity = await wallet.get(userId);

        if (!identity) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Get role from user info file
        const userInfoPath = path.join(process.cwd(), 'users', `${userId}.json`);
        let role = 'user'; // default role

        try {
            if (fs.existsSync(userInfoPath)) {
                const userInfo = JSON.parse(fs.readFileSync(userInfoPath, 'utf8'));
                role = userInfo.role;
                console.log('📋 Found role in user info:', role);
            } else {
                console.log('⚠️ No user info file found for:', userId);
            }
        } catch (err) {
            console.warn('⚠️ Error reading user info:', err.message);
        }

        const providedKey = clean(req.body.privateKey);
        const storedKey = clean(identity.credentials.privateKey);
        console.log("🧩 Provided:", providedKey.slice(0, 50));
        console.log("🧩 Stored:", storedKey.slice(0, 50));
        console.log("Equal?", providedKey === storedKey);
        console.log('provided length:', providedKey.length, 'stored length:', storedKey.length);
        console.log('provided sha256:', crypto.createHash('sha256').update(providedKey).digest('hex'));
        console.log('stored sha256:', crypto.createHash('sha256').update(storedKey).digest('hex'));
        if (providedKey !== storedKey) {
            return res.status(401).json({ success: false, message: "Invalid private key" });
        }

        // Compare the clean key bodie
        // Create JWT with extracted role
        const token = jwt.sign(
            { userId, role },
            JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.json({
            success: true,
            message: "Login successful",
            token,
            role,    // Role from users/{userId}.json file
            userId,
            registeredAt: fs.existsSync(userInfoPath) ? JSON.parse(fs.readFileSync(userInfoPath, 'utf8')).registeredAt : null
        });
    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ success: false, message: "Login failed", error: err.message });
    }
});



// app.post('/registerPatient', authMiddleware, async function (req, res, next) {
//     try {
//         let role; 
//         let {adminId, doctorId, userId, name, dob, city} = req.body;

//         // check request body
//         console.log("Received request:", req.body);
//         if (req.body.userId && req.body.adminId) {
//             userId = req.body.userId;

//             adminId = req.body.adminId;
//         } else {
//             console.log("Missing input data. Please enter all the user details.");
//             throw new Error("Missing input data. Please enter all the user details.");
//         }

//         role='patient';

//         //call registerEnrollUser function and pass the above as parameters to the function
//         const result = await helper.registerUser(adminId, doctorId, userId, role, { name, dob, city});
//         console.log("Result from user registration function:", result);

//         // check register function response and set API response accordingly 
//         res.status(200).send(result);
//     } catch (error) {
//         console.log("There was an error while registering the user. Error is ", error);
//         next(error);
//     }  
// });
app.post('/registerPatient', async function (req, res, next) {
    try {
        let { adminId, doctorId, userId, name, dob, city } = req.body;

        console.log("Received request:", req.body);

        if (!adminId || !userId || !name || !dob || !city) {
            throw new Error("Missing required input fields.");
        }

        const role = 'patient';

        // 🔹 Register and enroll patient user
        const result = await helper.registerUser(adminId, doctorId, userId, role, { name, dob, city });

        console.log("Result from helper.registerUser:", result);

        // 🔹 Extract credentials from helper result (already generated by CA)
        const { certificate, privateKey } = result.credentials;

        if (!certificate || !privateKey) {
            throw new Error(`Credentials not returned from helper.registerUser for ${userId}`);
        }

        // 🔹 Log private key for debugging/verification
        console.log(`✅ Patient ${userId} registered successfully`);
        console.log(`📋 Private Key:\n${privateKey}`);

        // 🔹 Return credentials for frontend to store securely
        res.status(200).json({
            success: true,
            message: `Patient ${userId} registered successfully.`,
            userId,
            role,
            credentials: {
                certificate,
                privateKey,
            },
        });

    } catch (error) {
        console.error("Error while registering patient:", error);
        next(error);
    }
});
// app.post("/onboardDoctor", authMiddleware, async function (req, res, next) {
//   try {
//     const { adminId, userId, name, hospitalName, city } = req.body;

//     if (!adminId || !userId || !name || !hospitalName || !city) {
//       throw new Error("Missing required fields: adminId, userId, name, hospitalName, city");
//     }

//     console.log("Received onboardDoctor request:", req.body);

//     const result = await helper.onboardDoctor(adminId, userId, { name, hospitalName, city });

//     res.status(result.statusCode).json(result);
//   } catch (error) {
//     console.error("Error while onboarding doctor:", error);
//     next(error);
//   }
// });



app.post('/onboardDoctor', async function (req, res, next) {
    try {
        let { adminId, userId, name, hospitalName, city, hospitalId } = req.body;

        console.log("Received onboardDoctor request:", req.body);

        if (!adminId || !userId || !name || !hospitalName || !city) {
            throw new Error("Missing required fields. Required: adminId, userId, name, hospitalName, city");
        }

        const role = 'doctor';

        // 🔹 Register and enroll the doctor via helper.registerUser
        // Pass hospitalId to helper so the chaincode invocation can be submitted by the hospital identity
        const result = await helper.registerUser(adminId, null, userId, role, { name, hospitalName, city }, hospitalId);
        console.log("Result from helper.registerUser:", result);

        // 🔹 Load the newly created identity from wallet
        const walletPath = path.join(process.cwd(), "wallet");
        const wallet = await Wallets.newFileSystemWallet(walletPath);
        const identity = await wallet.get(userId);

        if (!identity) {
            throw new Error(`Identity for ${userId} not found in wallet`);
        }

        const { certificate, privateKey } = identity.credentials;

        // 🔹 Call chaincode function to onboard doctor on ledger
        // const { contract } = await getContractInstance(adminId); // helper to connect to Fabric network

        // const args = {
        //   doctorId: userId,
        //   hospitalName,
        //   name,
        //   city
        // };

        // const tx = await contract.submitTransaction("onboardDoctor", JSON.stringify(args));
        // const response = tx.toString();

        // 🔹 Send success response using ledgerResponse returned by helper
        res.status(200).json({
            success: true,
            message: `Doctor ${userId} onboarded successfully.`,
            ledgerResponse: result.ledgerResponse || null,
            credentials: {
                certificate,
                privateKey
            }
        });

    } catch (error) {
        console.error("Error while onboarding doctor:", error);
        next(error);
    }
});


// Onboard a hospital (register & enroll via CA). Protected endpoint.
app.post('/onboardHospital', async function (req, res, next) {
    try {
        const { adminId, hospitalId } = req.body;

        if (!adminId || !hospitalId) {
            return res.status(400).json({ message: 'adminId and hospitalId are required' });
        }

        // Load network configuration
        const ccpPath = path.resolve(__dirname, '..', 'fabric-samples', 'test-network', 'organizations', 'peerOrganizations', 'org1.example.com', 'connection-org1.json');
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        // CA client
        const caURL = ccp.certificateAuthorities['ca.org1.example.com'].url;
        const ca = new (require('fabric-ca-client'))(caURL);

        // Wallet
        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);

        // Check if hospital already exists
        const existing = await wallet.get(hospitalId);
        if (existing) {
            return res.status(200).json({ message: `Hospital ${hospitalId} already exists in wallet` });
        }

        // Ensure admin identity exists
        const adminIdentity = await wallet.get(adminId);
        if (!adminIdentity) {
            return res.status(400).json({ message: `Admin identity ${adminId} not found in wallet` });
        }

        const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
        const adminUser = await provider.getUserContext(adminIdentity, adminId);

        // Register hospital with CA, including attrs role=hospital and uuid
        const secret = await ca.register({
            affiliation: 'org1.department1',
            enrollmentID: hospitalId,
            role: 'client',
            attrs: [
                { name: 'role', value: 'hospital', ecert: true },
                { name: 'uuid', value: hospitalId, ecert: true },
            ],
        }, adminUser);

        const enrollment = await ca.enroll({
            enrollmentID: hospitalId,
            enrollmentSecret: secret,
            attr_reqs: [
                { name: 'role', optional: false },
                { name: 'uuid', optional: false },
            ],
        });

        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: ccp.organizations['Org1'].mspid || 'Org1MSP',
            type: 'X.509',
        };

        await wallet.put(hospitalId, x509Identity);
        const userInfo = {
            userId: hospitalId,
            role: 'hospital',
            registeredAt: new Date().toISOString()
        };

        const usersDir = path.join(process.cwd(), 'users');
        if (!fs.existsSync(usersDir)) {
            fs.mkdirSync(usersDir);
        }

        // Store user info in a JSON file
        const userInfoPath = path.join(usersDir, `${userInfo.userId}.json`);
        fs.writeFileSync(userInfoPath, JSON.stringify(userInfo, null, 2));

        console.log(`✅ Successfully registered and enrolled user ${userInfo.userId} (${userInfo.role}) and imported it into the wallet.`);
        console.log(`✅ Created user info file at ${userInfoPath}`);

        // 🔹 Log hospital credentials for debugging
        console.log(`✅ Hospital ${hospitalId} onboarded successfully`);
        console.log(`📋 Private Key:\n${enrollment.key.toBytes()}`);

        return res.status(200).json({
            success: true,
            message: `Hospital ${hospitalId} registered and enrolled successfully`,
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
        });
    } catch (error) {
        console.error('Error onboarding hospital:', error);
        next(error);
    }
});

app.post('/loginPatient', async function (req, res, next) {
    try {
        let userId;

        // check request body        
        if (req.body.userId) {
            userId = req.body.userId;

        } else {
            console.log("Missing input data. Please enter all the user details.");
            throw new Error("Missing input data. Please enter all the user details.");
        }

        const result = await helper.login(userId);
        console.log("Result from user login function: ", result);
        //check response returned by login function and set API response accordingly
        res.status(200).send(result);
    } catch (error) {
        console.log("There was an error while logging in. Error is ", error);
        next(error);
    }

});


app.post('/queryHistoryOfAsset', async function (req, res, next) {
    try {
        //  queryHistory(ctx, Id)
        let userId = req.body.userId;
        let recordId = req.body.recordId;

        const result = await query.getQuery('queryHistoryOfAsset', { recordId }, userId);
        // console.log("Response from chaincode", result);
        //check response returned by login function and set API response accordingly
        res.status(200).send(JSON.parse(result.data));
    } catch (error) {
        next(error);
    }
});


app.post('/addRecord', async function (req, res, next) {
  try {
    const { userId, patientId, diagnosis, prescription, documentUri } = req.body;

    if (!userId || !patientId || !diagnosis || !prescription) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: userId, patientId, diagnosis, prescription"
      });
    }

    // Include documentUri if present
    const args = { patientId, diagnosis, prescription, documentUri };

    const result = await invoke.invokeTransaction('addRecord', args, userId);

    res.status(200).json({
      success: true,
      message: `Record added successfully for patient ${patientId}`,
      data: result
    });

  } catch (error) {
    console.error('Error in addRecord:', error);

    if (error.message && error.message.includes('is not authorized for patient')) {
      return res.status(403).json({
        success: false,
        message: error.message
      });
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Error adding record'
    });
  }
});



app.post('/getAllRecordsByPatientId', async (req, res) => {
    try {
        const { doctorId, userId, patientId } = req.body;

        // -----------------------------------
        // 1️⃣ INPUT VALIDATION
        // -----------------------------------
        if (!doctorId || !userId || !patientId) {
            return res.status(400).json({
                success: false,
                message: "doctorId, userId and patientId are required"
            });
        }

        // -----------------------------------
        // 2️⃣ CHECK ACCESS FIRST (chaincode)
        // checkAccess(ctx, patientId, doctorId)
        // -----------------------------------
        // pass args as an object (getQuery will stringify before sending to chaincode)
        const accessArgs = { patientId, doctorId };

        const accessResult = await query.getQuery(
            "checkAccess",
            accessArgs,
            doctorId          // identity name in wallet
        );

        // getQuery returns a parsed JS object { authorized: boolean }
        const authorized = accessResult && accessResult.authorized === true;

        console.log('checkAccess result for', doctorId, patientId, '=>', accessResult);

        if (!authorized) {
            return res.status(403).json({
                success: false,
                message: "Access denied: Doctor is not authorized for this patient"
            });
        }

        // -----------------------------------
        // 3️⃣ FETCH ALL RECORDS (OLD STYLE)
        // getAllRecordsByPatientId(ctx, patientId, userId)
        // -----------------------------------
        console.log("Access granted. Fetching all records for patient:", patientId);
        const fetchArgs = {
            patientId,
            userId
        };

        const recordsResult = await query.getQuery(
            "getAllRecordsByPatientId",
            fetchArgs,        // old style → {patientId, userId}
            userId            // wallet identity used for fabric
        );

        return res.status(200).json({
            success: true,
            data: recordsResult
        });

    } catch (error) {
        console.error("Error in getAllRecordsByPatientId:", error);

        // If chaincode reports patient not found, return 404 with the chaincode message
        const msg = error?.message || "Internal Server Error";
        if (msg.includes('Patient') && msg.includes('not found')) {
            return res.status(404).json({ success: false, message: msg });
        }

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
});




app.post('/getRecordById', async function (req, res, next) {
    try {
        // getRecordById(ctx, patientId, recordId)
        const { userId, patientId, recordId } = req.body;
        const result = await query.getQuery('getRecordById', { patientId, recordId }, userId);

        console.log("Response from chaincode", result);
        res.status(200).send({ success: true, data: result });

    } catch (error) {
        next(error);
    }
});

app.post('/grantAccess', async function (req, res, next) {
    try {
        // call this from patient 
        // grantAccess(ctx, patientId, doctorIdToGrant) - call by patient
        const { userId, patientId, doctorIdToGrant } = req.body;
        const result = await invoke.invokeTransaction('grantAccess', { patientId: patientId, doctorIdToGrant: doctorIdToGrant }, userId);

        console.log("Response from chaincode", result);
        res.status(200).send({ success: true, data: result });

    } catch (error) {
        next(error);
    }
});

// create Faucet Wallet only admin can call.
// fetchLedger(ctx, timeStamp, amount, timeDelay)
app.post('/fetchLedger', async function (req, res, next) {
    try {
        let userId = req.body.userId;
        // fetchLedger(ctx)
        const result = await query.getQuery('fetchLedger', {}, userId);
        console.log("Response from chaincode", result);
        //check response returned by login function and set API response accordingly
        res.status(200).send({ success: true, data: result })

    } catch (error) {
        next(error);
    }
});


app.use((err, req, res, next) => {
    res.status(400).send(err.message);
});
