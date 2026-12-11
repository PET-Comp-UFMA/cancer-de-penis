import { Card, CardContent, CardMedia, Typography } from "@mui/material";
import Grid from "@mui/material/Grid";
import type { Author } from "../domain/authors";

type AuthorsGridProps = {
  authors: readonly Author[];
};

export default function AuthorsGrid({ authors }: AuthorsGridProps) {
  return (
    <Grid container spacing={4}>
      {authors.map((author, index) => (
        <Grid key={`${author.name}-${index}`} size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              borderRadius: 2,
              height: "100%",
              transition: "transform 0.3s ease, box-shadow 0.3s ease",
              "&:hover": {
                transform: "translateY(-8px)",
                boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
              },
            }}
          >
            {author.image ? <CardMedia component="img" height="240" image={author.image} alt="" loading="lazy" sx={{ objectFit: "cover", objectPosition: author.imagePosition ?? "center 10%" }} /> : <div style={{ height: 240, background: "#E7F3F3" }} aria-hidden="true" />}
            <CardContent sx={{ textAlign: "center", py: 3 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: "#1E6B73",
                  fontSize: "1.1rem",
                }}
              >
                {author.name}
              </Typography>
              {author.specialty ? (
                <Typography variant="body2" sx={{ mt: 1, color: "#00ACB1", fontSize: "0.9rem", fontWeight: 600 }}>
                  {author.specialty}
                </Typography>
              ) : null}
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
