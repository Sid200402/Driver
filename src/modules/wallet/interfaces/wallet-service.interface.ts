/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { DeductWalletDto } from '../dto/deduct-wallet.dto';
import { QueryWalletTransactionDto } from '../dto/query-wallet-transaction.dto';
import { QueryWalletDto } from '../dto/query-wallet.dto';
import { RechargeWalletDto } from '../dto/recharge-wallet.dto';
import { RefundWalletDto } from '../dto/refund-wallet.dto';
import { Wallet } from '../entities/wallet.entity';
import { WalletTransaction } from '../entities/wallet-transaction.entity';

export interface IWalletService {
  getOrCreateWallet(accountId: string): Promise<Wallet>;
  getBalance(accountId: string): Promise<{ balance: number; accountId: string }>;
  getAllBalances(query: QueryWalletDto): Promise<{ data: any[]; total: number }>;
  getWalletStats(): Promise<any>;
  recharge(rechargeDto: RechargeWalletDto): Promise<Wallet>;
  deduct(deductDto: DeductWalletDto): Promise<Wallet>;
  refund(refundDto: RefundWalletDto): Promise<Wallet>;
  getTransactions(query: QueryWalletTransactionDto): Promise<[WalletTransaction[], number]>;
}
