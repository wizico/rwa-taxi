use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token_2022,
    token_interface::{Mint, TokenAccount, TokenInterface},
};

declare_id!("2dX82DcsdLC87ynrGj6CgyfbEatwwKr1NVnXhnSXFkad");

/// DriveToken — RWA Taxi Marketplace on Solana
/// Anyone can list their car, investors buy fractional tokens,
/// oracle publishes income data, investors claim yield.

#[program]
pub mod drivetoken {
    use super::*;

    /// Anyone connects wallet and lists their car for tokenization.
    /// Creates a Token-2022 Mint + CarAccount PDA.
    pub fn initialize_car(
        ctx: Context<InitializeCar>,
        make: String,
        model: String,
        year: u16,
        token_price_lamports: u64,
        total_tokens: u64,
    ) -> Result<()> {
        require!(make.len() <= 32, ErrorCode::StringTooLong);
        require!(model.len() <= 32, ErrorCode::StringTooLong);
        require!(total_tokens > 0 && total_tokens <= 10_000, ErrorCode::InvalidTokenAmount);
        require!(token_price_lamports > 0, ErrorCode::InvalidPrice);

        let car = &mut ctx.accounts.car_account;
        car.owner = ctx.accounts.owner.key();
        car.mint = ctx.accounts.mint.key();
        car.make = make;
        car.model = model;
        car.year = year;
        car.token_price_lamports = token_price_lamports;
        car.total_tokens = total_tokens;
        car.sold_tokens = 0;
        car.total_income = 0;
        car.total_mileage = 0;
        car.total_rides = 0;
        let now = Clock::get()?.unix_timestamp;
        car.last_update = now;
        car.created_at = now;
        car.bump = ctx.bumps.car_account;
        car.yield_available = 0;
        car.yield_distributed = 0;

        msg!(
            "Car listed: {} {} {} | {} tokens at {} lamports each",
            car.make, car.model, car.year,
            car.total_tokens, car.token_price_lamports
        );

        Ok(())
    }

    /// Investor buys N tokens of a car. SOL goes to car vault PDA.
    pub fn buy_tokens(ctx: Context<BuyTokens>, amount: u64) -> Result<()> {
        require!(amount > 0, ErrorCode::InvalidTokenAmount);

        // Read car data before mutable borrow
        let car_owner = ctx.accounts.car_account.owner;
        let car_mint = ctx.accounts.car_account.mint;
        let car_bump = ctx.accounts.car_account.bump;
        let car_make = ctx.accounts.car_account.make.clone();
        let car_model = ctx.accounts.car_account.model.clone();
        let token_price = ctx.accounts.car_account.token_price_lamports;
        let sold = ctx.accounts.car_account.sold_tokens;
        let total = ctx.accounts.car_account.total_tokens;

        require!(sold + amount <= total, ErrorCode::InsufficientTokens);

        // Calculate cost in lamports
        let cost = token_price
            .checked_mul(amount)
            .ok_or(ErrorCode::Overflow)?;

        // Transfer SOL from investor to car vault
        let transfer_ix = anchor_lang::system_program::Transfer {
            from: ctx.accounts.investor.to_account_info(),
            to: ctx.accounts.car_vault.to_account_info(),
        };
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                transfer_ix,
            ),
            cost,
        )?;

        // Mint tokens to investor's token account using CarAccount PDA as authority
        let car_key = ctx.accounts.car_account.key();
        let seeds = &[
            b"car",
            car_owner.as_ref(),
            car_mint.as_ref(),
            &[car_bump],
        ];
        let signer_seeds = &[&seeds[..]];

        let mint_to_ctx = token_2022::MintTo {
            mint: ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.investor_token_account.to_account_info(),
            authority: ctx.accounts.car_account.to_account_info(),
        };
        token_2022::mint_to(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                mint_to_ctx,
                signer_seeds,
            ),
            amount,
        )?;

        // Now update the mutable reference
        ctx.accounts.car_account.sold_tokens += amount;

        msg!(
            "Bought {} tokens of {} {} for {} lamports",
            amount, car_make, car_model, cost
        );

        Ok(())
    }

    /// Oracle backend publishes income/mileage/rides data for a car.
    /// Only the designated oracle authority can call this.
    pub fn publish_oracle(
        ctx: Context<PublishOracle>,
        total_income: u64,
        total_mileage: u64,
        total_rides: u64,
    ) -> Result<()> {
        // C1: Access control enforced in PublishOracle accounts struct
        let car = &mut ctx.accounts.car_account;

        car.total_income = total_income;
        car.total_mileage = total_mileage;
        car.total_rides = total_rides;
        car.last_update = Clock::get()?.unix_timestamp;

        msg!(
            "Oracle update for {} {}: income={}, mileage={}, rides={}",
            car.make, car.model, total_income, total_mileage, total_rides
        );

        Ok(())
    }

    /// Car owner deposits yield (SOL) into the car vault for distribution.
    pub fn deposit_yield(ctx: Context<DepositYield>, amount: u64) -> Result<()> {
        require!(amount > 0, ErrorCode::InvalidPrice);

        let transfer_ix = anchor_lang::system_program::Transfer {
            from: ctx.accounts.owner.to_account_info(),
            to: ctx.accounts.car_vault.to_account_info(),
        };
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                transfer_ix,
            ),
            amount,
        )?;

        let car = &mut ctx.accounts.car_account;
        car.yield_available += amount;

        msg!("Deposited {} lamports yield for {} {}", amount, car.make, car.model);
        Ok(())
    }

    /// Investor claims their proportional share of available yield.
    pub fn claim_yield(ctx: Context<ClaimYield>) -> Result<()> {
        let car = &mut ctx.accounts.car_account;

        require!(car.yield_available > 0, ErrorCode::NoYieldAvailable);
        require!(car.sold_tokens > 0, ErrorCode::InvalidTokenAmount);

        // Get investor's token balance
        let investor_tokens = ctx.accounts.investor_token_account.amount;
        require!(investor_tokens > 0, ErrorCode::NoTokensHeld);

        // Calculate proportional yield
        let payout = car
            .yield_available
            .checked_mul(investor_tokens)
            .ok_or(ErrorCode::Overflow)?
            .checked_div(car.sold_tokens)
            .ok_or(ErrorCode::Overflow)?;

        require!(payout > 0, ErrorCode::NoYieldAvailable);

        // Transfer SOL from car vault to investor using CPI
        let car_key = car.key();
        let bump = ctx.bumps.car_vault;
        let seeds = &[
            b"vault",
            car_key.as_ref(),
            &[bump],
        ];
        let signer_seeds = &[&seeds[..]];

        let transfer_ix = anchor_lang::system_program::Transfer {
            from: ctx.accounts.car_vault.to_account_info(),
            to: ctx.accounts.investor.to_account_info(),
        };
        anchor_lang::system_program::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.system_program.to_account_info(),
                transfer_ix,
                signer_seeds,
            ),
            payout,
        )?;

        // C2: Use checked_sub — fail loudly on underflow instead of silently masking
        car.yield_available = car.yield_available
            .checked_sub(payout)
            .ok_or(ErrorCode::Overflow)?;
        car.yield_distributed = car.yield_distributed
            .checked_add(payout)
            .ok_or(ErrorCode::Overflow)?;

        msg!(
            "Claimed {} lamports yield ({} tokens / {} total)",
            payout, investor_tokens, car.sold_tokens
        );

        Ok(())
    }
}

// ============================================================
// Accounts
// ============================================================

#[derive(Accounts)]
#[instruction(make: String, model: String)]
pub struct InitializeCar<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        init,
        payer = owner,
        space = 8 + CarAccount::INIT_SPACE,
        seeds = [b"car", owner.key().as_ref(), mint.key().as_ref()],
        bump
    )]
    pub car_account: Account<'info, CarAccount>,

    /// Token-2022 Mint — created by the client before calling this ix
    #[account(
        mint::token_program = token_program,
    )]
    pub mint: InterfaceAccount<'info, Mint>,

    /// CHECK: Car vault PDA to hold SOL from token sales
    #[account(
        mut,
        seeds = [b"vault", car_account.key().as_ref()],
        bump,
    )]
    pub car_vault: SystemAccount<'info>,

    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct BuyTokens<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,

    #[account(
        mut,
        seeds = [b"car", car_account.owner.as_ref(), car_account.mint.as_ref()],
        bump = car_account.bump,
    )]
    pub car_account: Account<'info, CarAccount>,

    #[account(
        mut,
        address = car_account.mint,
        mint::token_program = token_program,
    )]
    pub mint: InterfaceAccount<'info, Mint>,

    /// Investor's associated token account for this mint
    #[account(
        init_if_needed,
        payer = investor,
        associated_token::mint = mint,
        associated_token::authority = investor,
        associated_token::token_program = token_program,
    )]
    pub investor_token_account: InterfaceAccount<'info, TokenAccount>,

    /// CHECK: Car vault PDA
    #[account(
        mut,
        seeds = [b"vault", car_account.key().as_ref()],
        bump,
    )]
    pub car_vault: SystemAccount<'info>,

    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct PublishOracle<'info> {
    /// C1: Oracle authority — constrained to be the centralized platform oracle.
    /// Only the backend system can publish data, preventing owners from inflating income.
    #[account(
        constraint = oracle.key().to_string() == "AiBastRdp65VVJ38o6B2iPvmPh3RvPYkvU5kUJG2tfg" @ ErrorCode::UnauthorizedOracle
    )]
    pub oracle: Signer<'info>,

    #[account(
        mut,
        seeds = [b"car", car_account.owner.as_ref(), car_account.mint.as_ref()],
        bump = car_account.bump,
    )]
    pub car_account: Account<'info, CarAccount>,
}

#[derive(Accounts)]
pub struct DepositYield<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        mut,
        seeds = [b"car", car_account.owner.as_ref(), car_account.mint.as_ref()],
        bump = car_account.bump,
        has_one = owner,
    )]
    pub car_account: Account<'info, CarAccount>,

    /// CHECK: Car vault PDA
    #[account(
        mut,
        seeds = [b"vault", car_account.key().as_ref()],
        bump,
    )]
    pub car_vault: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ClaimYield<'info> {
    #[account(mut)]
    pub investor: Signer<'info>,

    #[account(
        mut,
        seeds = [b"car", car_account.owner.as_ref(), car_account.mint.as_ref()],
        bump = car_account.bump,
    )]
    pub car_account: Account<'info, CarAccount>,

    #[account(
        associated_token::mint = car_account.mint,
        associated_token::authority = investor,
        associated_token::token_program = token_program,
    )]
    pub investor_token_account: InterfaceAccount<'info, TokenAccount>,

    /// CHECK: Car vault PDA — pays out yield
    #[account(
        mut,
        seeds = [b"vault", car_account.key().as_ref()],
        bump,
    )]
    pub car_vault: SystemAccount<'info>,

    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

// ============================================================
// State
// ============================================================

#[account]
#[derive(InitSpace)]
pub struct CarAccount {
    pub owner: Pubkey,
    pub mint: Pubkey,
    #[max_len(32)]
    pub make: String,
    #[max_len(32)]
    pub model: String,
    pub year: u16,
    pub token_price_lamports: u64,
    pub total_tokens: u64,
    pub sold_tokens: u64,
    // Oracle data
    pub total_income: u64,
    pub total_mileage: u64,
    pub total_rides: u64,
    pub last_update: i64,
    pub created_at: i64,
    pub bump: u8,
    // Yield
    pub yield_available: u64,
    pub yield_distributed: u64,
}

// ============================================================
// Errors
// ============================================================

#[error_code]
pub enum ErrorCode {
    #[msg("String exceeds maximum length of 32 characters")]
    StringTooLong,
    #[msg("Invalid token amount")]
    InvalidTokenAmount,
    #[msg("Invalid price")]
    InvalidPrice,
    #[msg("Not enough tokens remaining")]
    InsufficientTokens,
    #[msg("Arithmetic overflow")]
    Overflow,
    #[msg("No yield available to claim")]
    NoYieldAvailable,
    #[msg("You don't hold any tokens for this car")]
    NoTokensHeld,
    #[msg("Unauthorized oracle: only car owner can publish data")]
    UnauthorizedOracle,
}
