package id.kantongku.app;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class PaymentNotice {
    private static final Pattern IGNORE = Pattern.compile(
        "otp|kode|pin\\b|password|verifikasi|promo|cashback|gagal|pending|diproses|dibatalkan|reversal|menunggu|akan |permintaan|jangan|maksimal|limit|saldo", Pattern.CASE_INSENSITIVE);
    private static final Pattern MONEY = Pattern.compile(
        "\\bRp\\.?\\s*((?:\\d{1,3}(?:\\.\\d{3})+|\\d+))(?:,00)?(?!\\d|[.,]\\d)", Pattern.CASE_INSENSITIVE);
    private static final Pattern IN = Pattern.compile("transfer masuk|dana masuk|menerima|dikreditkan", Pattern.CASE_INSENSITIVE);
    private static final Pattern OUT = Pattern.compile("pembayaran|pembelian|transfer keluar|debit|membayar", Pattern.CASE_INSENSITIVE);
    final long amount;
    final String type;

    private PaymentNotice(long amount, String type) {
        this.amount = amount;
        this.type = type;
    }

    static PaymentNotice parse(String text) {
        if (IGNORE.matcher(text).find()) return null;
        boolean income = IN.matcher(text).find();
        boolean expense = OUT.matcher(text).find();
        if (income == expense || (expense && !text.contains("berhasil") && !text.contains("Berhasil"))) return null;
        Matcher match = MONEY.matcher(text);
        if (!match.find()) return null;
        String digits = match.group(1).replace(".", "");
        if (digits.length() > 13 || match.find()) return null;
        long amount = Long.parseLong(digits);
        return amount == 0 ? null : new PaymentNotice(amount, income ? "income" : "expense");
    }
}