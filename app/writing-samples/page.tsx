import { routeMetadata } from '@/lib/metadata'
import { Page, PageHeader } from '@/components/layout/PageHeader'

export const metadata = {
  ...routeMetadata('/writing-samples'),
  title: 'Technical writing samples',
  description: 'Published technical writing, editing, and documentation architecture by Kimberly Garmoe.',
}

type RelatedLink = {
  label: string
  href: string
}

type Sample = {
  title: string
  href: string
  role: string
  note?: string
  related?: RelatedLink[]
}

const awsSamples: Sample[] = [
  {
    title: 'AWS CloudHSM client SDK migration',
    href: 'https://docs.aws.amazon.com/cloudhsm/latest/userguide/client-sdk-migration.html',
    role: 'Editor',
    note: "Substantially rewrote engineers' drafts.",
    related: [
      {
        label: 'SDK comparison',
        href: 'https://docs.aws.amazon.com/cloudhsm/latest/userguide/sdk3-compare.html',
      },
      {
        label: 'Migrate PKCS #11 library (SDK 3 → 5)',
        href: 'https://docs.aws.amazon.com/cloudhsm/latest/userguide/pkcs11-migrate-to-sdk-5.html',
      },
    ],
  },
  {
    title: 'AWS KMS best practices (AWS Prescriptive Guidance)',
    href: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/aws-kms-best-practices/introduction.html',
    role: 'Technical editor',
    related: [
      {
        label: 'PDF',
        href: 'https://docs.aws.amazon.com/pdfs/prescriptive-guidance/latest/aws-kms-best-practices/aws-kms-best-practices.pdf',
      },
    ],
  },
  {
    title: 'AWS Managed Microsoft AD (Hybrid Edition)',
    href: 'https://docs.aws.amazon.com/directoryservice/latest/admin-guide/aws-hybrid-directory.html',
    role: 'Writer',
    related: [
      {
        label: 'API reference',
        href: 'https://docs.aws.amazon.com/directoryservice/latest/devguide/API_CreateHybridAD.html',
      },
    ],
  },
  {
    title: 'AWS Private CA Connector for Active Directory',
    href: 'https://docs.aws.amazon.com/privateca/latest/userguide/connector-for-ad.html',
    role: 'Owner',
    related: [
      {
        label: 'API reference',
        href: 'https://docs.aws.amazon.com/pca-connector-ad/latest/APIReference/Welcome.html',
      },
      {
        label: 'Prerequisites',
        href: 'https://docs.aws.amazon.com/privateca/latest/userguide/connector-for-ad-getting-started-prerequisites.html',
      },
    ],
  },
  {
    title: 'AWS cryptography services (Encryption best practices)',
    href: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/encryption-best-practices/aws-cryptography-services.html',
    role: 'Technical editor',
  },
  {
    title: 'AWS Certificate Manager: HTTP validation',
    href: 'https://docs.aws.amazon.com/acm/latest/userguide/http-validation.html',
    role: 'Writer',
  },
  {
    title: 'AWS Certificate Manager: Troubleshooting HTTP validation',
    href: 'https://docs.aws.amazon.com/acm/latest/userguide/troubleshooting-HTTP-validation.html',
    role: 'Writer',
  },
  {
    title: 'AWS Secrets Manager managed policy: SecretsManagerReadWrite',
    href: 'https://docs.aws.amazon.com/secretsmanager/latest/userguide/reference_available-policies.html#security-iam-awsmanpol-SecretsManagerReadWrite',
    role: 'Writer',
    related: [
      {
        label: 'JSON policy',
        href: 'https://docs.aws.amazon.com/aws-managed-policy/latest/reference/SecretsManagerReadWrite.html#SecretsManagerReadWrite-json',
      },
    ],
  },
  {
    title: 'AWS Clean Rooms: Cryptographic computing',
    href: 'https://docs.aws.amazon.com/clean-rooms/latest/userguide/crypto-computing.html',
    role: 'Writer',
  },
]

const chefSamples: Sample[] = [
  {
    title: 'Chef Automate API documentation',
    href: 'https://docs.chef.io/automate/api',
    role: 'Pipeline / API reference',
    note: 'Generated API reference from OpenAPI specs through the docs-as-code pipeline.',
  },
  {
    title: 'Chef Habitat: Origins',
    href: 'https://docs.chef.io/habitat/builder/on_prem/origins/',
    role: 'Writer',
  },
  {
    title: 'Chef Habitat: Origin membership & RBAC',
    href: 'https://docs.chef.io/habitat/builder/on_prem/origins/rbac/',
    role: 'Writer',
  },
  {
    title: 'Chef Infra overview',
    href: 'https://docs.chef.io/client/19/overview/chef_overview/',
    role: 'Writer',
  },
  {
    title: 'Chef Habitat Builder API',
    href: 'https://docs.chef.io/habitat/builder_api/',
    role: 'Writer',
  },
]

function SampleSection({ heading, samples }: { heading: string; samples: Sample[] }) {
  return (
    <section className="mb-16 md:mb-20">
      <div className="border-t border-line pt-6 mb-8">
        <h2 className="label text-ink-muted">{heading}</h2>
      </div>
      <ul className="list-none m-0 p-0 divide-y divide-line">
        {samples.map(({ title, href, role, note, related }) => (
          <li
            key={href}
            className="py-7 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] gap-2 md:gap-16 items-baseline"
          >
            <p className="label text-ochre">{role}</p>
            <div className="space-y-2 max-w-3xl">
              <h3 className="font-display font-semibold text-title text-ink">
                <a href={href} className="no-underline hover:text-ochre transition-colors">
                  {title} ↗
                </a>
              </h3>
              {note && <p className="text-ink-muted">{note}</p>}
              {related && related.length > 0 && (
                <ul className="list-none m-0 p-0 pt-1 flex flex-wrap gap-x-6 gap-y-1 font-mono text-[0.8rem]">
                  {related.map(item => (
                    <li key={item.href}>
                      <a href={item.href} className="text-ink-muted hover:text-ochre">
                        {item.label} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function WritingSamplesPage() {
  return (
    <Page>
      <PageHeader
        eyebrow="Samples"
        title="Technical writing"
        subtitle="Published documentation I wrote, edited, or owned."
      />
      <SampleSection heading="AWS" samples={awsSamples} />
      <SampleSection heading="Chef" samples={chefSamples} />
    </Page>
  )
}
