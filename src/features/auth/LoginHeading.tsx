interface LoginHeadingProps {
  title: string
  description: string
}

export function LoginHeading({ title, description }: LoginHeadingProps) {
  return (
    <>
      <h1 className="font-heading text-2xl leading-8 font-semibold lg:text-base lg:leading-snug lg:font-medium">
        {title}
      </h1>
      <p className="text-base text-muted-foreground lg:text-sm">{description}</p>
    </>
  )
}
