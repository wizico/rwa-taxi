/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/drivetoken.json`.
 */
export type Drivetoken = {
  "address": "FdGTFdWJLGJucoXKb7HY3BFPgCfCaCsZX7jXESfcMtSn",
  "metadata": {
    "name": "drivetoken",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "RWA Taxi Tokenization on Solana"
  },
  "docs": [
    "DriveToken — RWA Taxi Marketplace on Solana",
    "Anyone can list their car, investors buy fractional tokens,",
    "oracle publishes income data, investors claim yield."
  ],
  "instructions": [
    {
      "name": "buyTokens",
      "docs": [
        "Investor buys N tokens of a car. SOL goes to car vault PDA."
      ],
      "discriminator": [
        189,
        21,
        230,
        133,
        247,
        2,
        110,
        42
      ],
      "accounts": [
        {
          "name": "investor",
          "writable": true,
          "signer": true
        },
        {
          "name": "carAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  97,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "car_account.owner",
                "account": "carAccount"
              },
              {
                "kind": "account",
                "path": "car_account.mint",
                "account": "carAccount"
              }
            ]
          }
        },
        {
          "name": "mint",
          "writable": true
        },
        {
          "name": "investorTokenAccount",
          "docs": [
            "Investor's associated token account for this mint"
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "investor"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "carVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "carAccount"
              }
            ]
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "claimYield",
      "docs": [
        "Investor claims their proportional share of available yield."
      ],
      "discriminator": [
        49,
        74,
        111,
        7,
        186,
        22,
        61,
        165
      ],
      "accounts": [
        {
          "name": "investor",
          "writable": true,
          "signer": true
        },
        {
          "name": "carAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  97,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "car_account.owner",
                "account": "carAccount"
              },
              {
                "kind": "account",
                "path": "car_account.mint",
                "account": "carAccount"
              }
            ]
          }
        },
        {
          "name": "investorTokenAccount",
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "investor"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "car_account.mint",
                "account": "carAccount"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "carVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "carAccount"
              }
            ]
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "depositYield",
      "docs": [
        "Car owner deposits yield (SOL) into the car vault for distribution."
      ],
      "discriminator": [
        204,
        126,
        164,
        36,
        57,
        174,
        68,
        139
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true,
          "relations": [
            "carAccount"
          ]
        },
        {
          "name": "carAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  97,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "car_account.owner",
                "account": "carAccount"
              },
              {
                "kind": "account",
                "path": "car_account.mint",
                "account": "carAccount"
              }
            ]
          }
        },
        {
          "name": "carVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "carAccount"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "initializeCar",
      "docs": [
        "Anyone connects wallet and lists their car for tokenization.",
        "Creates a Token-2022 Mint + CarAccount PDA."
      ],
      "discriminator": [
        77,
        65,
        17,
        16,
        229,
        175,
        148,
        74
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true
        },
        {
          "name": "carAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  97,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "mint",
          "docs": [
            "Token-2022 Mint — created by the client before calling this ix"
          ]
        },
        {
          "name": "carVault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "carAccount"
              }
            ]
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "make",
          "type": "string"
        },
        {
          "name": "model",
          "type": "string"
        },
        {
          "name": "year",
          "type": "u16"
        },
        {
          "name": "tokenPriceLamports",
          "type": "u64"
        },
        {
          "name": "totalTokens",
          "type": "u64"
        }
      ]
    },
    {
      "name": "publishOracle",
      "docs": [
        "Oracle backend publishes income/mileage/rides data for a car.",
        "Only the designated oracle authority can call this."
      ],
      "discriminator": [
        6,
        31,
        98,
        71,
        98,
        96,
        50,
        125
      ],
      "accounts": [
        {
          "name": "oracle",
          "docs": [
            "Oracle authority — only this signer can update data"
          ],
          "signer": true
        },
        {
          "name": "carAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  97,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "car_account.owner",
                "account": "carAccount"
              },
              {
                "kind": "account",
                "path": "car_account.mint",
                "account": "carAccount"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "totalIncome",
          "type": "u64"
        },
        {
          "name": "totalMileage",
          "type": "u64"
        },
        {
          "name": "totalRides",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "carAccount",
      "discriminator": [
        164,
        111,
        205,
        167,
        132,
        100,
        131,
        126
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "stringTooLong",
      "msg": "String exceeds maximum length of 32 characters"
    },
    {
      "code": 6001,
      "name": "invalidTokenAmount",
      "msg": "Invalid token amount"
    },
    {
      "code": 6002,
      "name": "invalidPrice",
      "msg": "Invalid price"
    },
    {
      "code": 6003,
      "name": "insufficientTokens",
      "msg": "Not enough tokens remaining"
    },
    {
      "code": 6004,
      "name": "overflow",
      "msg": "Arithmetic overflow"
    },
    {
      "code": 6005,
      "name": "noYieldAvailable",
      "msg": "No yield available to claim"
    },
    {
      "code": 6006,
      "name": "noTokensHeld",
      "msg": "You don't hold any tokens for this car"
    }
  ],
  "types": [
    {
      "name": "carAccount",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "make",
            "type": "string"
          },
          {
            "name": "model",
            "type": "string"
          },
          {
            "name": "year",
            "type": "u16"
          },
          {
            "name": "tokenPriceLamports",
            "type": "u64"
          },
          {
            "name": "totalTokens",
            "type": "u64"
          },
          {
            "name": "soldTokens",
            "type": "u64"
          },
          {
            "name": "totalIncome",
            "type": "u64"
          },
          {
            "name": "totalMileage",
            "type": "u64"
          },
          {
            "name": "totalRides",
            "type": "u64"
          },
          {
            "name": "lastUpdate",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "yieldAvailable",
            "type": "u64"
          },
          {
            "name": "yieldDistributed",
            "type": "u64"
          }
        ]
      }
    }
  ]
};
