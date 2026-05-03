import PDFDocument from "pdfkit";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { formatDa, formatDate, fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type ReceiptRouteProps = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: ReceiptRouteProps) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }

  const { id } = await params;
  const prisma = getPrisma();
  const receipt = await prisma.receipt.findUnique({
    where: { id },
    include: {
      student: true,
      subscription: {
        include: {
          class: {
            include: {
              module: true,
              level: true,
              teacher: true,
            },
          },
        },
      },
    },
  });

  if (!receipt) {
    return NextResponse.json({ error: "Recu introuvable" }, { status: 404 });
  }

  const doc = new PDFDocument({ margin: 48, size: "A4" });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc
    .fontSize(22)
    .fillColor("#0D1F3C")
    .text("Twenty Academy - KAIS", { align: "center" });
  doc
    .moveDown(0.4)
    .fontSize(14)
    .fillColor("#F2A623")
    .text("Recu de paiement", { align: "center" });

  doc.moveDown(2);
  doc.fontSize(11).fillColor("#0D1F3C");
  doc.text(`Numero de recu: ${receipt.receiptNumber}`);
  doc.text(`Date emission: ${formatDate(receipt.issuedAt)}`);
  doc.text(`Etudiant: ${fullName(receipt.student)}`);
  doc.text(`Parent: ${receipt.student.parentName}`);
  doc.text(`Telephone: ${receipt.student.parentPhone}`);

  if (receipt.subscription) {
    doc.moveDown();
    doc.text(`Classe: ${receipt.subscription.class.module.name} - ${receipt.subscription.class.level.name}`);
    doc.text(`Enseignant: Pr. ${fullName(receipt.subscription.class.teacher)}`);
    doc.text(`Periode: ${formatDate(receipt.subscription.startDate)} au ${formatDate(receipt.subscription.expirationDate)}`);
    doc.text(`Seances: ${receipt.subscription.totalSessions}`);
  }

  doc.moveDown();
  doc.fontSize(16).text(`Montant paye: ${formatDa(receipt.amount)}`);

  doc.moveDown(3);
  doc.fontSize(11).text(`Signature: ${receipt.signedBy ?? "Administration"}`);
  doc.moveDown(2);
  doc
    .fontSize(9)
    .fillColor("#64748B")
    .text("Ce recu a ete genere automatiquement par le systeme Twenty Academy KAIS.", {
      align: "center",
    });

  doc.end();
  const pdf = await done;

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="recu-${receipt.receiptNumber}.pdf"`,
    },
  });
}
